'use client';

import Link from 'next/link';
import { Stethoscope } from 'lucide-react';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-50 border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="bg-primary-600 rounded-lg p-2">
                <Stethoscope className="h-6 w-6 text-white" />
              </div>
              <span className="font-bold text-xl text-gray-900">
                NowMed
              </span>
            </Link>
            <p className="text-gray-600 text-sm max-w-md">
              Find available doctors near you with verified appointment
              availability. We help you connect with healthcare providers
              quickly and easily.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/search"
                  className="text-gray-600 hover:text-primary-600 text-sm"
                >
                  Find Doctors
                </Link>
              </li>
              <li>
                <Link
                  href="/specialties"
                  className="text-gray-600 hover:text-primary-600 text-sm"
                >
                  Specialties
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-gray-600 hover:text-primary-600 text-sm"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-gray-600 hover:text-primary-600 text-sm"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Legal</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/privacy"
                  className="text-gray-600 hover:text-primary-600 text-sm"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-gray-600 hover:text-primary-600 text-sm"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/hipaa"
                  className="text-gray-600 hover:text-primary-600 text-sm"
                >
                  HIPAA Notice
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-200 mt-8 pt-8 text-center text-sm text-gray-500">
          <p>&copy; {currentYear} NowMed. All rights reserved.</p>
          <p className="mt-1">
            This service is for informational purposes only and does not
            constitute medical advice.
          </p>
        </div>
      </div>
    </footer>
  );
}
