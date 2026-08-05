import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Box,
  CheckCircle2,
  ChevronLeft,
  Code2,
  Database,
  FolderCheck,
  Home,
  Layers2,
  Megaphone,
  Moon,
  Package,
  Search,
  Settings,
  Sparkles,
  User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const registrationMethods = [
  {
    key: "deployed-agent",
    title: "Deployed Agent",
    description:
      "Register an already deployed agent by providing its endpoint for validation.",
    icon: Database,
    actions: ["Authenticate endpoint", "Validate Connection"],
  },
  {
    key: "source-code",
    title: "Source Code",
    description:
      "Register your agent by submitting its source code for platform-managed.",
    icon: Code2,
    actions: ["Authenticate endpoint", "Validate Connection"],
  },
  {
    key: "packaged-agent",
    title: "Packaged Agent",
    description:
      "Register a packaged agent artifact that is ready for deployment.",
    icon: Box,
    actions: ["Authenticate endpoint", "Validate Connection"],
  },
];

const authMethods = [
  {
    key: "api-key",
    title: "API Key",
    description: "For agents acting on behalf of authenticated users.",
    icon: Sparkles,
    details: ["Client ID", "Client Secret", "Authorization Endpoint"],
  },
  {
    key: "bearer",
    title: "Bearer",
    description: "For agents acting on behalf of authenticated users.",
    icon: User,
    details: ["Client ID", "Client Secret", "Authorization Endpoint"],
  },
  {
    key: "oauth",
    title: "OAuth",
    description: "For agents acting on behalf of authenticated users.",
    icon: Settings,
    details: ["Client ID", "Client Secret", "Authorization Endpoint"],
  },
  {
    key: "jwt",
    title: "JWT",
    description: "For agents acting on behalf of authenticated users.",
    icon: Sparkles,
    details: ["Client ID", "Client Secret", "Authorization Endpoint"],
  },
];

export default function RegistrationMethodSelection({
  onBack,
  onGetStarted,
  selectedMethod,
  setSelectedMethod,
  hideLayout = false,
}) {
  const currentMethod = selectedMethod || "deployed-agent";
  if (hideLayout) {
  return (
    <>
      {/* Registration Cards */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {registrationMethods.map((method) => {
          const Icon = method.icon;
          const isSelected = currentMethod === method.key;

          return (
            <Card
              key={method.key}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedMethod(method.key)}
              className={`relative min-h-[260px] cursor-pointer rounded-xl border bg-white p-5 transition
              ${
                isSelected
                  ? "border-[#2F8C83] ring-1 ring-[#2F8C83]"
                  : "border-[#E1E6EA] hover:border-[#95C8C3]"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DEE5EA] bg-white">
                  <Icon className="h-5 w-5 text-[#4B5563]" />
                </div>

                <div
                  className={`h-5 w-5 rounded-full border ${
                    isSelected
                      ? "border-[#2F8C83] bg-[#2F8C83]"
                      : "border-[#D8DEE5]"
                  }`}
                />
              </div>

              <h3 className="mt-5 text-base font-semibold">
                {method.title}
              </h3>

              <p className="mt-2 text-sm text-[#667085]">
                {method.description}
              </p>

              <div className="mt-5 flex flex-col gap-2">
                {method.actions.map((action) => (
                  <span
                    key={action}
                    className="w-fit rounded bg-[#F1F4F5] px-2 py-1 text-[11px]"
                  >
                    {action}
                  </span>
                ))}
              </div>

              <div className="absolute bottom-5 left-5 flex items-center gap-1 text-xs font-semibold text-[#2F8C83]">
                <span className="flex h-3.5 w-3.5 items-center justify-center rounded-sm border border-[#2F8C83] text-[10px]">
                  i
                </span>
                Know more about steps
              </div>
            </Card>
          );
        })}
      </div>

      {/* Authentication Guidelines */}
      <section className="mt-7">
        <h2 className="text-base font-semibold text-[#1F2937]">
          Authentication guidelines for deployed agent
        </h2>

        <p className="mt-1 text-sm text-[#667085]">
          Review the supported authentication methods and ensure your
          deployed agent supports one of them.
        </p>

        <Card className="mt-4 rounded-xl border border-[#DDE8EA] p-5">
          <h3 className="text-sm font-semibold">
            Supported Authentication Methods
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {authMethods.map((method) => {
              const Icon = method.icon;

              return (
                <div
                  key={method.key}
                  className="rounded-xl border border-[#E4E8ED] p-4"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border">
                    <Icon className="h-4 w-4 text-[#7CA34F]" />
                  </div>

                  <h4 className="mt-4 text-sm font-semibold">
                    {method.title}
                  </h4>

                  <p className="mt-2 text-xs text-[#667085]">
                    {method.description}
                  </p>

                  <div className="mt-4">
                    <p className="text-xs font-semibold">
                      Required Details
                    </p>

                    <ul className="mt-2 space-y-1 text-xs text-[#667085]">
                      {method.details.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </section>
    </>
  );
}
  return (
    <div className="min-h-screen bg-[#FBFBFA]">
      <div className="flex min-h-screen">
        {/* Left Sidebar */}
        <aside className="w-[72px] border-r border-[#EEF0F2] bg-white">
          <div className="flex h-full flex-col items-center">
            <div className="mt-5 flex h-9 w-9 items-center justify-center">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#BFD9D5]">
                <div className="h-2 w-2 rounded-full bg-[#86C65A]" />
              </div>
            </div>

            <div className="mt-8 flex flex-col items-center gap-5 text-[#8A939F]">
              <FolderCheck className="h-4 w-4" />
              <Sparkles className="h-4 w-4" />
              <FolderCheck className="h-4 w-4" />
              <Home className="h-4 w-4" />

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#8BC766] text-white">
                <Layers2 className="h-4 w-4" />
              </div>

              <Settings className="h-4 w-4" />
              <Megaphone className="h-4 w-4" />
              <Package className="h-4 w-4" />
            </div>

            <div className="mt-auto mb-6">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3D4C7]">
                <User className="h-4 w-4 text-[#344054]" />
              </div>
            </div>
          </div>
        </aside>

        {/* Main Area */}
        <main className="flex-1">
          {/* Top Bar */}
          <header className="flex h-[72px] items-center justify-between border-b border-[#EEF0F2] bg-white px-8">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#BFD9D5]">
                <div className="h-2 w-2 rounded-full bg-[#86C65A]" />
              </div>

              <span className="text-sm font-semibold tracking-wide text-[#344054]">
                REINVENTION.AI
              </span>
            </div>

            <div className="flex items-center gap-5 text-[#8A939F]">
              <Search className="h-4 w-4" />
              <Moon className="h-4 w-4" />
              <div className="relative">
                <Bell className="h-4 w-4" />
                <span className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full bg-[#48BFA5]" />
              </div>
            </div>
          </header>

          {/* Content */}
          <div className="mx-auto max-w-[1120px] px-8 py-8">
            {/* Back Link */}
            <button
              type="button"
              className="mb-8 flex items-center gap-2 text-sm font-semibold text-[#2F8C83]"
              onClick={onBack}
            >
              <ChevronLeft className="h-4 w-4" />
              Register and Activate
            </button>

            {/* Step Header */}
            <div>
              <p className="text-sm font-semibold text-[#596273]">
                Step 2
              </p>

              <h1 className="mt-1 text-lg font-semibold text-[#1F2937]">
                Choose Registration Method, How would you like to contribute your agent?
              </h1>
            </div>

            {/* Registration Cards */}
            <div className="mt-6 grid grid-cols-3 gap-8">
              {registrationMethods.map((method) => {
                const Icon = method.icon;
                const isSelected = currentMethod === method.key;

                return (
                  <Card
                    key={method.key}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedMethod(method.key)}
                    className={`
                          relative h-[320px] cursor-pointer rounded-xl border bg-white
                          px-6 py-6 shadow-none transition
                      ${
                        isSelected
                          ? "border-[#2F8C83] ring-1 ring-[#2F8C83]"
                          : "border-[#E1E6EA] hover:border-[#95C8C3]"
                      }
                    `}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DEE5EA] bg-white">
                        <Icon className="h-5 w-5 text-[#4B5563]" />
                      </div>

                      <div
                        className={`
                          flex h-5 w-5 items-center justify-center rounded-full border
                          ${
                            isSelected
                              ? "border-[#2F8C83] bg-[#2F8C83]"
                              : "border-[#D8DEE5] bg-white"
                          }
                        `}
                      >
                        {isSelected && (
                          <CheckCircle2 className="h-4 w-4 text-white" />
                        )}
                      </div>
                    </div>

                    <h2 className="mt-8 text-[24px] font-semibold text-[#1F2937]">
                      {method.title}
                    </h2>

                    <p className="mt-4 max-w-[260px] text-[15px] leading-7 text-[#667085]">
                      {method.description}
                    </p>

                    <div className="mt-8 flex flex-col items-start gap-3">
                      {method.actions.map((action) => (
                        <span
                          key={action}
                          className="
                            rounded-md
                            bg-[#F4F6F8]
                            px-3
                            py-1.5
                            text-[12px]
                            font-medium
                            text-[#51606F]
                            "
                        >
                          {action}
                        </span>
                      ))}
                    </div>

                    <div className="absolute bottom-7 left-6 flex items-center gap-1 text-xs font-semibold text-[#2F8C83]">
                      <span className="flex h-3.5 w-3.5 items-center justify-center rounded-sm border border-[#2F8C83] text-[10px]">
                        i
                      </span>
                      Know more about steps
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Authentication Guidelines */}
            <section className="mt-7">
              <h2 className="text-base font-semibold text-[#1F2937]">
                Authentication guidelines for deployed agent
              </h2>

              <p className="mt-1 text-sm text-[#667085]">
                Review the supported authentication methods and ensure your deployed agent supports one of them.
              </p>

              <Card className="mt-4 rounded-xl border border-[#DDE8EA] bg-white p-5 shadow-none">
                <h3 className="text-sm font-semibold text-[#344054]">
                  Supported Authentication Methods
                </h3>

                <div className="mt-4 grid grid-cols-4 gap-4">
                  {authMethods.map((method) => {
                    const Icon = method.icon;

                    return (
                      <div
                        key={method.key}
                        className="rounded-xl border border-[#E4E8ED] bg-white p-4"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E3E8EF] bg-white">
                          <Icon className="h-4 w-4 text-[#7CA34F]" />
                        </div>

                        <h4 className="mt-4 text-sm font-semibold text-[#1F2937]">
                          {method.title}
                        </h4>

                        <p className="mt-2 text-xs leading-4 text-[#667085]">
                          {method.description}
                        </p>

                        <div className="mt-4">
                          <p className="text-xs font-semibold text-[#344054]">
                            Required Details
                          </p>

                          <ul className="mt-2 space-y-1 text-xs text-[#667085]">
                            {method.details.map((item) => (
                              <li key={item} className="flex items-start gap-1">
                                <span className="mt-1 h-1 w-1 rounded-full bg-[#2F8C83]" />
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </section>
          </div>

          {/* Fixed Footer */}
          <div className="fixed bottom-0 left-[72px] right-0 border-t border-[#EEF0F2] bg-white px-8 py-4">
            <div className="mx-auto flex max-w-[1120px] justify-end">
              <Button
                className="
                  bg-[#2F8C83]
                  text-white
                  hover:bg-[#26766F]
                "
                onClick={() => onGetStarted?.(selectedMethod)}
              >
                Let's get started
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}