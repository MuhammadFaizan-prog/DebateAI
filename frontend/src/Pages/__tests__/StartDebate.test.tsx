import { fireEvent, render, screen } from "@testing-library/react";
import type { ContextType } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { AuthContext } from "@/context/authContext";
import StartDebate from "../StartDebate";

function openStartDebate(auth?: ContextType<typeof AuthContext>) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        initialEntries={["/startDebate"]}
      >
        <Routes>
          <Route path="/startDebate" element={<StartDebate />} />
          <Route path="/auth" element={<h1>Sign in</h1>} />
          <Route path="/bot-selection" element={<h1>Choose a bot</h1>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

it("reports a missing AuthProvider instead of silently treating the user as a guest", () => {
  expect(() => openStartDebate()).toThrow("StartDebate must be used within an AuthProvider");
});

it.each([
  { authenticated: false, heading: "Sign in" },
  { authenticated: true, heading: "Choose a bot" },
])("routes correctly when authenticated is $authenticated", ({ authenticated, heading }) => {
  openStartDebate({
    token: authenticated ? "test-token" : null,
    isAuthenticated: authenticated,
    loading: false,
    error: null,
    handleError: vi.fn(),
    clearError: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    signup: vi.fn(),
    verifyEmail: vi.fn(),
    forgotPassword: vi.fn(),
    confirmForgotPassword: vi.fn(),
    googleLogin: vi.fn(),
    resendVerification: vi.fn(),
  });
  fireEvent.click(screen.getByRole("button", { name: /practice with bot/i }));
  expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
});
