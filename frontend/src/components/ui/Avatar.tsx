'use client';

import { cn } from '@/lib/utils';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  status?: 'online' | 'offline' | 'busy' | 'away';
  className?: string;
  imageUrl?: string;
}

// Generate a consistent gradient based on the name
const gradients = [
  'from-rose-400 to-pink-500',
  'from-orange-400 to-amber-500',
  'from-amber-400 to-yellow-500',
  'from-lime-400 to-green-500',
  'from-emerald-400 to-teal-500',
  'from-cyan-400 to-sky-500',
  'from-blue-400 to-indigo-500',
  'from-violet-400 to-purple-500',
  'from-fuchsia-400 to-pink-500',
  'from-pink-400 to-rose-500',
];

function getGradientFromName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % gradients.length;
  return gradients[index];
}

function getInitials(name: string): string {
  // Handle titles like "Dr."
  const cleanName = name.replace(/^(Dr\.?|Mr\.?|Ms\.?|Mrs\.?)\s*/i, '');

  const parts = cleanName.trim().split(/\s+/);

  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }

  // Get first letter of first name and first letter of last name
  const firstInitial = parts[0][0] || '';
  const lastInitial = parts[parts.length - 1][0] || '';

  return (firstInitial + lastInitial).toUpperCase();
}

const sizes = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-20 h-20 text-xl',
  xl: 'w-32 h-32 text-3xl',
};

const statusSizes = {
  sm: 'w-2 h-2',
  md: 'w-3 h-3',
  lg: 'w-4 h-4',
  xl: 'w-5 h-5',
};

const statusColors = {
  online: 'bg-green-500',
  offline: 'bg-gray-400',
  busy: 'bg-red-500',
  away: 'bg-yellow-500',
};

export function Avatar({
  name,
  size = 'md',
  status,
  className,
  imageUrl,
}: AvatarProps) {
  const initials = getInitials(name);
  const gradient = getGradientFromName(name);

  return (
    <div className={cn('relative inline-block', className)}>
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          className={cn(
            'rounded-full object-cover ring-2 ring-white shadow-md',
            sizes[size]
          )}
        />
      ) : (
        <div
          className={cn(
            'rounded-full flex items-center justify-center font-bold text-white bg-gradient-to-br shadow-md ring-2 ring-white',
            sizes[size],
            gradient
          )}
        >
          {initials}
        </div>
      )}

      {status && (
        <span
          className={cn(
            'absolute bottom-0 right-0 rounded-full ring-2 ring-white',
            statusSizes[size],
            statusColors[status]
          )}
        />
      )}
    </div>
  );
}

interface AvatarGroupProps {
  names: string[];
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function AvatarGroup({
  names,
  max = 4,
  size = 'md',
  className,
}: AvatarGroupProps) {
  const visibleNames = names.slice(0, max);
  const remainingCount = names.length - max;

  const overlapSizes = {
    sm: '-ml-2',
    md: '-ml-3',
    lg: '-ml-4',
  };

  return (
    <div className={cn('flex items-center', className)}>
      {visibleNames.map((name, index) => (
        <div
          key={name + index}
          className={cn(index > 0 && overlapSizes[size])}
          style={{ zIndex: visibleNames.length - index }}
        >
          <Avatar name={name} size={size} />
        </div>
      ))}

      {remainingCount > 0 && (
        <div
          className={cn(
            'rounded-full flex items-center justify-center font-medium text-gray-600 bg-gray-200 ring-2 ring-white',
            sizes[size],
            overlapSizes[size]
          )}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
}
