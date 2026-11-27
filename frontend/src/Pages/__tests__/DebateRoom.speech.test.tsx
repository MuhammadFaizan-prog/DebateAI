import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DebateRoom from "../DebateRoom";

vi.mock("@/services/vsbot", () => ({
  sendDebateMessage: vi.fn(),
  judgeDebate: vi.fn(),
  concedeDebate: vi.fn(),
}));

class FakeRecognition {
  static latest: FakeRecognition;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  start = vi.fn();
  stop = vi.fn();

  constructor() {
    FakeRecognition.latest = this;
  }
}

function openRoom() {
  const room = render(
    <MemoryRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      initialEntries={[{
        pathname: "/debateRoom",
        state: {
          userId: "user",
          botName: "Rookie Rick",
          botLevel: "Easy",
          topic: "Test topic",
          stance: "For",
          debateId: "speech-test",
          phaseTimings: [{ name: "Opening", time: 60 }],
        },
      }]}
    >
      <DebateRoom />
    </MemoryRouter>,
  );
  const mic = screen.getByRole("button", { name: "Send" }).previousElementSibling!;
  fireEvent.click(mic);
  return { room, mic, recognition: FakeRecognition.latest };
}

describe("DebateRoom speech recognition", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it("resumes after silence while the user is still dictating", () => {
    const { recognition } = openRoom();
    expect(recognition.start).toHaveBeenCalledTimes(1);

    act(() => {
      recognition.onerror?.({ error: "no-speech" });
      recognition.onend?.();
      vi.advanceTimersByTime(250);
    });

    expect(recognition.start).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("textbox")).toHaveAttribute("readonly");
  });

  it("cancels a scheduled restart when the user stops", () => {
    const { mic, recognition } = openRoom();
    act(() => recognition.onend?.());
    fireEvent.click(mic);
    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(recognition.start).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("textbox")).not.toHaveAttribute("readonly");
  });

  it("does not resume after permission is denied", () => {
    const { recognition } = openRoom();
    act(() => {
      recognition.onerror?.({ error: "not-allowed" });
      recognition.onend?.();
      vi.advanceTimersByTime(250);
    });

    expect(recognition.start).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("textbox")).not.toHaveAttribute("readonly");
  });

  it("clears a pending restart on unmount", () => {
    const { room, recognition } = openRoom();
    act(() => recognition.onend?.());
    room.unmount();
    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(recognition.start).toHaveBeenCalledTimes(1);
  });
});
