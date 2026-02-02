'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';
import { Button } from './Button';
import { cn } from '@/lib/utils';

type IllustrationType = 'search' | 'documents' | 'people' | 'calendar' | 'location' | 'error';

interface EmptyStateProps {
  title: string;
  description: string;
  illustration?: IllustrationType;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  children?: ReactNode;
}

const illustrations: Record<IllustrationType, ReactNode> = {
  search: (
    <svg
      className="w-32 h-32 mx-auto"
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="52" cy="52" r="40" className="fill-primary-100" />
      <circle cx="52" cy="52" r="28" className="fill-white stroke-primary-300" strokeWidth="3" />
      <path
        d="M72 72L96 96"
        className="stroke-primary-500"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle cx="52" cy="52" r="16" className="fill-primary-50" />
      <path
        d="M44 52H60M52 44V60"
        className="stroke-primary-400"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  ),
  documents: (
    <svg
      className="w-32 h-32 mx-auto"
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="24" y="16" width="64" height="80" rx="4" className="fill-primary-100" />
      <rect x="32" y="24" width="72" height="88" rx="4" className="fill-white stroke-primary-300" strokeWidth="2" />
      <rect x="44" y="40" width="48" height="4" rx="2" className="fill-primary-200" />
      <rect x="44" y="52" width="36" height="4" rx="2" className="fill-primary-200" />
      <rect x="44" y="64" width="42" height="4" rx="2" className="fill-primary-200" />
      <rect x="44" y="76" width="28" height="4" rx="2" className="fill-primary-200" />
      <circle cx="88" cy="88" r="24" className="fill-secondary-100" />
      <path
        d="M80 88L86 94L96 84"
        className="stroke-secondary-500"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  people: (
    <svg
      className="w-32 h-32 mx-auto"
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="64" cy="40" r="20" className="fill-primary-100" />
      <circle cx="64" cy="40" r="16" className="fill-white stroke-primary-300" strokeWidth="2" />
      <ellipse cx="64" cy="96" rx="36" ry="20" className="fill-primary-100" />
      <ellipse cx="64" cy="94" rx="28" ry="16" className="fill-white stroke-primary-300" strokeWidth="2" />
      <circle cx="100" cy="48" r="12" className="fill-secondary-100" />
      <circle cx="100" cy="48" r="10" className="fill-white stroke-secondary-300" strokeWidth="2" />
      <circle cx="28" cy="48" r="12" className="fill-secondary-100" />
      <circle cx="28" cy="48" r="10" className="fill-white stroke-secondary-300" strokeWidth="2" />
    </svg>
  ),
  calendar: (
    <svg
      className="w-32 h-32 mx-auto"
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="16" y="24" width="96" height="88" rx="8" className="fill-primary-100" />
      <rect x="24" y="32" width="80" height="72" rx="4" className="fill-white stroke-primary-300" strokeWidth="2" />
      <rect x="24" y="32" width="80" height="20" rx="4" className="fill-primary-500" />
      <rect x="40" y="12" width="4" height="24" rx="2" className="fill-primary-400" />
      <rect x="84" y="12" width="4" height="24" rx="2" className="fill-primary-400" />
      <rect x="36" y="60" width="12" height="12" rx="2" className="fill-primary-100" />
      <rect x="56" y="60" width="12" height="12" rx="2" className="fill-secondary-500" />
      <rect x="76" y="60" width="12" height="12" rx="2" className="fill-primary-100" />
      <rect x="36" y="80" width="12" height="12" rx="2" className="fill-primary-100" />
      <rect x="56" y="80" width="12" height="12" rx="2" className="fill-primary-100" />
      <rect x="76" y="80" width="12" height="12" rx="2" className="fill-primary-100" />
    </svg>
  ),
  location: (
    <svg
      className="w-32 h-32 mx-auto"
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="64" cy="108" rx="32" ry="8" className="fill-gray-200" />
      <path
        d="M64 16C44 16 28 32 28 52C28 76 64 104 64 104C64 104 100 76 100 52C100 32 84 16 64 16Z"
        className="fill-primary-100 stroke-primary-400"
        strokeWidth="2"
      />
      <circle cx="64" cy="52" r="16" className="fill-white stroke-primary-500" strokeWidth="3" />
      <circle cx="64" cy="52" r="6" className="fill-primary-500" />
    </svg>
  ),
  error: (
    <svg
      className="w-32 h-32 mx-auto"
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="64" cy="64" r="48" className="fill-red-100" />
      <circle cx="64" cy="64" r="36" className="fill-white stroke-red-300" strokeWidth="3" />
      <path
        d="M64 40V72"
        className="stroke-red-500"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="64" cy="88" r="4" className="fill-red-500" />
    </svg>
  ),
};

export function EmptyState({
  title,
  description,
  illustration = 'search',
  primaryAction,
  secondaryAction,
  className,
  children,
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={cn('text-center py-12 px-4', className)}
    >
      {/* Gradient accent background */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-64 h-64 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-full blur-3xl opacity-50" />
        </div>

        {/* Illustration */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative mb-6"
        >
          {illustrations[illustration]}
        </motion.div>
      </div>

      {/* Title */}
      <motion.h3
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="text-xl font-semibold text-gray-900 mb-2"
      >
        {title}
      </motion.h3>

      {/* Description */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.3 }}
        className="text-gray-600 max-w-md mx-auto mb-6"
      >
        {description}
      </motion.p>

      {/* Actions */}
      {(primaryAction || secondaryAction) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3"
        >
          {primaryAction && (
            <Button onClick={primaryAction.onClick}>
              {primaryAction.label}
            </Button>
          )}
          {secondaryAction && (
            <Button variant="secondary" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          )}
        </motion.div>
      )}

      {/* Custom content */}
      {children && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.5 }}
          className="mt-6"
        >
          {children}
        </motion.div>
      )}
    </motion.div>
  );
}
