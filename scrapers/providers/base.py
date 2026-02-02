"""
Base Healthcare Data Provider

Abstract base class for all country-specific healthcare data providers.
Includes:
- Adaptive rate limiting with token bucket algorithm
- Checkpoint system for resumable scraping
- Circuit breaker pattern for API failure handling
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field, asdict
from datetime import datetime
from typing import List, Optional, Dict, Any, Generator
from enum import Enum
import json
import os
import time
import threading
import requests
from tenacity import retry, stop_after_attempt, wait_exponential


@dataclass
class StandardizedDoctor:
    """
    Country-agnostic doctor data model.
    All providers must convert their data to this format.
    """
    # Required fields
    first_name: str
    last_name: str
    specialty_primary: str
    country_code: str

    # Credential information (international)
    credential_system: str  # e.g., 'NPI', 'GMC', 'AHPRA'
    credential_id: str

    # Optional fields
    specialty_secondary: Optional[str] = None

    # Contact info
    phone: Optional[str] = None
    phone_country_code: Optional[str] = None
    email: Optional[str] = None

    # Practice info
    practice_name: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    region: Optional[str] = None  # State/province/region
    postal_code: Optional[str] = None

    # Coordinates
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    # License info
    license_number: Optional[str] = None
    license_region: Optional[str] = None

    # Additional info
    board_certified: bool = False
    years_experience: Optional[int] = None
    accepts_new_patients: bool = True
    languages: List[str] = field(default_factory=list)

    # Legacy US fields (for backward compatibility)
    npi: Optional[str] = None
    state: Optional[str] = None
    zip: Optional[str] = None
    license_state: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for API submission."""
        data = asdict(self)
        # Remove None values
        return {k: v for k, v in data.items() if v is not None}

    def to_json(self) -> str:
        """Convert to JSON string."""
        return json.dumps(self.to_dict(), indent=2)


class CircuitState(Enum):
    """Circuit breaker states."""
    CLOSED = "closed"      # Normal operation
    OPEN = "open"          # Failures exceeded threshold, blocking requests
    HALF_OPEN = "half_open"  # Testing if service recovered


@dataclass
class CircuitBreakerConfig:
    """Configuration for the circuit breaker."""
    failure_threshold: int = 5  # Number of failures before opening
    recovery_timeout: float = 60.0  # Seconds to wait before testing recovery
    half_open_max_calls: int = 3  # Max calls to test in half-open state


class CircuitBreaker:
    """
    Circuit breaker pattern implementation.
    Prevents cascading failures by stopping requests when a service is unhealthy.
    """

    def __init__(self, config: Optional[CircuitBreakerConfig] = None):
        self.config = config or CircuitBreakerConfig()
        self._state = CircuitState.CLOSED
        self._failure_count = 0
        self._last_failure_time: Optional[float] = None
        self._half_open_calls = 0
        self._lock = threading.Lock()

    @property
    def state(self) -> CircuitState:
        with self._lock:
            if self._state == CircuitState.OPEN:
                # Check if recovery timeout has passed
                if self._last_failure_time and \
                   time.time() - self._last_failure_time >= self.config.recovery_timeout:
                    self._state = CircuitState.HALF_OPEN
                    self._half_open_calls = 0
            return self._state

    def is_available(self) -> bool:
        """Check if the circuit allows requests."""
        current_state = self.state
        if current_state == CircuitState.CLOSED:
            return True
        if current_state == CircuitState.HALF_OPEN:
            with self._lock:
                if self._half_open_calls < self.config.half_open_max_calls:
                    self._half_open_calls += 1
                    return True
        return False

    def record_success(self):
        """Record a successful call."""
        with self._lock:
            if self._state == CircuitState.HALF_OPEN:
                # Service recovered, close the circuit
                self._state = CircuitState.CLOSED
            self._failure_count = 0

    def record_failure(self):
        """Record a failed call."""
        with self._lock:
            self._failure_count += 1
            self._last_failure_time = time.time()

            if self._state == CircuitState.HALF_OPEN:
                # Still failing, reopen the circuit
                self._state = CircuitState.OPEN
            elif self._failure_count >= self.config.failure_threshold:
                self._state = CircuitState.OPEN

    def reset(self):
        """Reset the circuit breaker to initial state."""
        with self._lock:
            self._state = CircuitState.CLOSED
            self._failure_count = 0
            self._last_failure_time = None
            self._half_open_calls = 0


class TokenBucket:
    """
    Token bucket algorithm for adaptive rate limiting.
    Allows bursting while maintaining average rate limit.
    """

    def __init__(
        self,
        rate: float,  # tokens per second
        capacity: int,  # maximum tokens
        initial_tokens: Optional[int] = None
    ):
        self.rate = rate
        self.capacity = capacity
        self._tokens = initial_tokens if initial_tokens is not None else capacity
        self._last_refill = time.time()
        self._lock = threading.Lock()

    def _refill(self):
        """Refill tokens based on elapsed time."""
        now = time.time()
        elapsed = now - self._last_refill
        new_tokens = elapsed * self.rate
        self._tokens = min(self.capacity, self._tokens + new_tokens)
        self._last_refill = now

    def acquire(self, tokens: int = 1, blocking: bool = True, timeout: Optional[float] = None) -> bool:
        """
        Acquire tokens from the bucket.

        Args:
            tokens: Number of tokens to acquire
            blocking: Whether to wait for tokens to become available
            timeout: Maximum time to wait (None = wait indefinitely)

        Returns:
            True if tokens were acquired, False otherwise
        """
        start_time = time.time()

        while True:
            with self._lock:
                self._refill()

                if self._tokens >= tokens:
                    self._tokens -= tokens
                    return True

                if not blocking:
                    return False

                # Calculate wait time for tokens to become available
                needed = tokens - self._tokens
                wait_time = needed / self.rate

            if timeout is not None:
                elapsed = time.time() - start_time
                if elapsed + wait_time > timeout:
                    return False
                wait_time = min(wait_time, timeout - elapsed)

            time.sleep(min(wait_time, 0.1))  # Check periodically

    def tokens_available(self) -> float:
        """Get current number of available tokens."""
        with self._lock:
            self._refill()
            return self._tokens


@dataclass
class Checkpoint:
    """Checkpoint for resumable scraping."""
    provider_name: str
    timestamp: str
    last_processed_id: Optional[str] = None
    last_processed_page: int = 0
    total_processed: int = 0
    region: Optional[str] = None
    specialty: Optional[str] = None
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Checkpoint':
        return cls(**data)


class CheckpointManager:
    """
    Manages checkpoints for resumable scraping operations.
    Saves state to disk so scraping can resume after interruption.
    """

    def __init__(self, checkpoint_dir: str = ".checkpoints"):
        self.checkpoint_dir = checkpoint_dir
        os.makedirs(checkpoint_dir, exist_ok=True)

    def _get_checkpoint_path(self, provider_name: str) -> str:
        return os.path.join(self.checkpoint_dir, f"{provider_name}_checkpoint.json")

    def save(self, checkpoint: Checkpoint):
        """Save checkpoint to disk."""
        path = self._get_checkpoint_path(checkpoint.provider_name)
        with open(path, 'w') as f:
            json.dump(checkpoint.to_dict(), f, indent=2)

    def load(self, provider_name: str) -> Optional[Checkpoint]:
        """Load checkpoint from disk."""
        path = self._get_checkpoint_path(provider_name)
        if not os.path.exists(path):
            return None
        try:
            with open(path, 'r') as f:
                data = json.load(f)
            return Checkpoint.from_dict(data)
        except (json.JSONDecodeError, KeyError) as e:
            print(f"Warning: Failed to load checkpoint: {e}")
            return None

    def delete(self, provider_name: str):
        """Delete checkpoint file."""
        path = self._get_checkpoint_path(provider_name)
        if os.path.exists(path):
            os.remove(path)

    def exists(self, provider_name: str) -> bool:
        """Check if a checkpoint exists."""
        return os.path.exists(self._get_checkpoint_path(provider_name))


class HealthcareDataProvider(ABC):
    """
    Abstract base class for healthcare data providers.

    Each country-specific provider must implement:
    - fetch_doctors(): Generator that yields StandardizedDoctor objects
    - get_provider_info(): Returns metadata about the provider
    """

    def __init__(
        self,
        rate_limit_delay: float = 0.5,
        max_retries: int = 3,
        requests_per_second: float = 2.0,
        burst_capacity: int = 10,
        checkpoint_interval: int = 100,
        checkpoint_dir: str = ".checkpoints",
    ):
        """
        Initialize the provider.

        Args:
            rate_limit_delay: Legacy delay between API requests (seconds)
            max_retries: Maximum number of retry attempts for failed requests
            requests_per_second: Target rate for token bucket
            burst_capacity: Maximum burst size for rate limiting
            checkpoint_interval: Save checkpoint every N records
            checkpoint_dir: Directory for checkpoint files
        """
        self.rate_limit_delay = rate_limit_delay
        self.max_retries = max_retries
        self.checkpoint_interval = checkpoint_interval

        # Adaptive rate limiting
        self._rate_limiter = TokenBucket(
            rate=requests_per_second,
            capacity=burst_capacity
        )

        # Circuit breaker
        self._circuit_breaker = CircuitBreaker(CircuitBreakerConfig(
            failure_threshold=5,
            recovery_timeout=60.0,
            half_open_max_calls=3
        ))

        # Checkpoint management
        self._checkpoint_manager = CheckpointManager(checkpoint_dir)
        self._current_checkpoint: Optional[Checkpoint] = None
        self._processed_count = 0

        # HTTP session
        self.session = requests.Session()
        self._setup_session()

    def _setup_session(self):
        """Configure the HTTP session."""
        self.session.headers.update({
            'User-Agent': f'HealthcareMarketplace-{self.__class__.__name__}/1.0',
            'Accept': 'application/json',
        })

    @property
    @abstractmethod
    def country_code(self) -> str:
        """Return the ISO 3166-1 alpha-2 country code."""
        pass

    @property
    @abstractmethod
    def credential_system(self) -> str:
        """Return the credential system code (e.g., 'NPI', 'GMC')."""
        pass

    @property
    @abstractmethod
    def provider_name(self) -> str:
        """Return a human-readable name for the provider."""
        pass

    @abstractmethod
    def fetch_doctors(
        self,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        max_records: Optional[int] = None,
    ) -> Generator[StandardizedDoctor, None, None]:
        """
        Fetch doctors from the data source.

        This is a generator that yields StandardizedDoctor objects.
        Implementing classes should handle pagination internally.

        Args:
            region: Optional region/state filter
            specialty: Optional specialty filter
            max_records: Optional maximum number of records to fetch

        Yields:
            StandardizedDoctor objects
        """
        pass

    @abstractmethod
    def validate_credential(self, credential_id: str) -> bool:
        """
        Validate a credential ID format.

        Args:
            credential_id: The credential ID to validate

        Returns:
            True if valid, False otherwise
        """
        pass

    def get_provider_info(self) -> Dict[str, Any]:
        """
        Return metadata about this provider.

        Returns:
            Dictionary with provider information
        """
        return {
            'country_code': self.country_code,
            'credential_system': self.credential_system,
            'provider_name': self.provider_name,
            'rate_limit_delay': self.rate_limit_delay,
            'circuit_breaker_state': self._circuit_breaker.state.value,
            'available_tokens': self._rate_limiter.tokens_available(),
        }

    def get_checkpoint(self) -> Optional[Checkpoint]:
        """Get the current or saved checkpoint."""
        return self._current_checkpoint or self._checkpoint_manager.load(self.provider_name)

    def clear_checkpoint(self):
        """Clear the saved checkpoint."""
        self._checkpoint_manager.delete(self.provider_name)
        self._current_checkpoint = None
        self._processed_count = 0

    def _update_checkpoint(
        self,
        last_processed_id: Optional[str] = None,
        last_processed_page: int = 0,
        region: Optional[str] = None,
        specialty: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ):
        """Update and save checkpoint."""
        self._processed_count += 1

        if self._processed_count % self.checkpoint_interval == 0:
            self._current_checkpoint = Checkpoint(
                provider_name=self.provider_name,
                timestamp=datetime.utcnow().isoformat(),
                last_processed_id=last_processed_id,
                last_processed_page=last_processed_page,
                total_processed=self._processed_count,
                region=region,
                specialty=specialty,
                metadata=metadata or {}
            )
            self._checkpoint_manager.save(self._current_checkpoint)

    def _should_resume_from(self, current_id: str, checkpoint: Checkpoint) -> bool:
        """Check if we should skip this record based on checkpoint."""
        if not checkpoint.last_processed_id:
            return False
        # For string IDs, we compare lexicographically
        return current_id <= checkpoint.last_processed_id

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=10),
    )
    def _make_request(
        self,
        url: str,
        method: str = 'GET',
        params: Optional[Dict] = None,
        data: Optional[Dict] = None,
        timeout: int = 30,
    ) -> requests.Response:
        """
        Make an HTTP request with retry logic, rate limiting, and circuit breaker.

        Args:
            url: Request URL
            method: HTTP method
            params: Query parameters
            data: Request body
            timeout: Request timeout in seconds

        Returns:
            Response object

        Raises:
            RuntimeError: If circuit breaker is open
            requests.RequestException: If request fails after retries
        """
        # Check circuit breaker
        if not self._circuit_breaker.is_available():
            raise RuntimeError(
                f"Circuit breaker is open for {self.provider_name}. "
                f"Service appears to be unavailable."
            )

        # Acquire rate limit token
        if not self._rate_limiter.acquire(blocking=True, timeout=30):
            raise RuntimeError("Rate limit timeout exceeded")

        try:
            response = self.session.request(
                method=method,
                url=url,
                params=params,
                json=data,
                timeout=timeout,
            )
            response.raise_for_status()

            # Record success
            self._circuit_breaker.record_success()
            return response

        except requests.RequestException as e:
            # Record failure
            self._circuit_breaker.record_failure()
            raise

    def format_phone(self, phone: Optional[str]) -> Optional[str]:
        """
        Format phone number. Override in subclasses for country-specific formatting.

        Args:
            phone: Raw phone number

        Returns:
            Formatted phone number or None
        """
        if not phone:
            return None

        # Basic cleanup
        digits = ''.join(c for c in phone if c.isdigit())
        return digits if digits else None

    def normalize_specialty(self, specialty: str) -> str:
        """
        Normalize specialty name. Override in subclasses for country-specific mapping.

        Args:
            specialty: Raw specialty name

        Returns:
            Normalized specialty name
        """
        return specialty.strip().title()

    def close(self):
        """Close the session and save final checkpoint."""
        # Save final checkpoint if we processed any records
        if self._processed_count > 0 and self._current_checkpoint:
            self._checkpoint_manager.save(self._current_checkpoint)
        self.session.close()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.close()
