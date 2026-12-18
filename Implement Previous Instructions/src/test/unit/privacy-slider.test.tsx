import { describe, it, expect } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { PrivacySliderSection } from "../../app/components/PrivacySliderSection";

describe("Unit: Interactive Privacy Slider Section", () => {
  it("renders a single comparison visual with CrackFlow initially visible and supports keyboard + button controls", () => {
    const { container } = render(<PrivacySliderSection />);

    expect(
      screen.getByRole("heading", { name: /Your Privacy\.\s*Your Control\./i })
    ).toBeInTheDocument();
    expect(screen.getByText("Drag to Reveal / Hide")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "CrackFlow Visible" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "CrackFlow Hidden" })).toBeInTheDocument();

    // Only one visible <img> (the top overlay <img> has aria-hidden="true")
    const allImgs = container.querySelectorAll("img");
    expect(allImgs.length).toBe(2);

    const slider = screen.getByRole("slider", {
      name: /Comparison slider to hide or reveal CrackFlow overlay/i,
    });
    // Initial default: 82% CrackFlow visible (sliderPos = 18%)
    expect(slider).toHaveAttribute("aria-valuenow", "82");

    // ArrowRight hides CrackFlow overlay (reduces visible %)
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider).toHaveAttribute("aria-valuenow", "77");

    // ArrowLeft reveals CrackFlow overlay (increases visible %)
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider).toHaveAttribute("aria-valuenow", "82");

    // Clicking "CrackFlow Hidden" jumps to 0% visible
    fireEvent.click(screen.getByRole("button", { name: "CrackFlow Hidden" }));
    expect(slider).toHaveAttribute("aria-valuenow", "0");

    // Clicking "CrackFlow Visible" jumps to 100% visible
    fireEvent.click(screen.getByRole("button", { name: "CrackFlow Visible" }));
    expect(slider).toHaveAttribute("aria-valuenow", "100");
  });
});
