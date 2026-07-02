"use client";

import React from "react";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen bg-white">
      {/* LEFT SIDE: Login Form */}
      <div className="flex w-full flex-col lg:w-1/2">
        {/* Back Button */}
        <div className="p-6">
          <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 text-gray-400 hover:bg-gray-100 transition-colors">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-center px-8 sm:px-16 md:px-24 lg:px-32">
          {/* Logo */}
          <div className="mb-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#7C5CFC] shadow-lg shadow-indigo-200">
              <span className="text-3xl font-bold text-white">A</span>
            </div>
          </div>

          {/* Header */}
          <div className="mb-10">
            <h1 className="text-3xl font-bold text-gray-900">Welcome Back!</h1>
            <p className="mt-2 text-sm text-gray-400">
              Please Sign In to continue
            </p>
          </div>

          {/* Form */}
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Email</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                <input
                  type="email"
                  placeholder="example @mail.com"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-[#7C5CFC] focus:ring-2 focus:ring-[#7C5CFC]/10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  type="password"
                  placeholder="Password"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-[#7C5CFC] focus:ring-2 focus:ring-[#7C5CFC]/10"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-gray-300 text-[#7C5CFC] focus:ring-[#7C5CFC]"
                />
                <span className="text-sm text-gray-500">Remember me</span>
              </label>
              <button className="text-sm font-semibold text-[#7C5CFC] hover:underline">
                Forgot Password
              </button>
            </div>

            <button className="w-full rounded-xl bg-[#7C5CFC] py-4 font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-[#6a4ae0] active:scale-[0.98]">
              Login
            </button>
          </div>

          {/* Footer */}
          <p className="mt-10 text-center text-sm text-gray-500">
            Not a member?{" "}
            <button className="font-bold text-[#7C5CFC] hover:underline">
              Register Now
            </button>
          </p>
        </div>
      </div>

      {/* RIGHT SIDE: Illustration Background */}
      <div className="hidden lg:flex w-1/2 items-center justify-center bg-[#F8F9FE] p-12">
        <div className="relative w-full max-w-lg aspect-square flex items-center justify-center">
          {/* Using a placeholder 3D-style image */}
          <img
            src="https://img.freepik.com/free-vector/user-verification-unauthorized-access-prevention-private-account-authentication-cyber-security-people-entering-password-safety-measures-concept-illustration_335657-2591.jpg"
            alt="Security Illustration"
            className="w-full h-auto rounded-3xl mix-blend-multiply opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 to-transparent rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
