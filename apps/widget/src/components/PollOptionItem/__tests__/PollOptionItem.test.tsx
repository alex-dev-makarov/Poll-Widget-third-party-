import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PollOptionItem, pollOptionItemCss } from "../PollOptionItem";

const setup = (props: Partial<Parameters<typeof PollOptionItem>[0]> = {}) => {
  const onSelectionChange = vi.fn();
  render(
    <PollOptionItem
      id="react"
      label="React"
      count={3}
      percent={30}
      isSelected={false}
      onSelectionChange={onSelectionChange}
      {...props}
    />,
  );
  return { onSelectionChange };
};

describe("PollOptionItem", () => {
  it("renders label and count", () => {
    setup();
    expect(screen.getByText("React")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("exposes the option id as a data attribute", () => {
    setup({ id: "vue" });
    expect(document.querySelector("[data-option-id='vue']")).not.toBeNull();
  });

  it("reflects isSelected on the checkbox", () => {
    setup({ isSelected: true });
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("is unchecked when not selected", () => {
    setup();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("calls onSelectionChange(true) when checking", async () => {
    const { onSelectionChange } = setup();
    await userEvent.click(screen.getByRole("checkbox"));
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("calls onSelectionChange(false) when unchecking", async () => {
    const { onSelectionChange } = setup({ isSelected: true });
    await userEvent.click(screen.getByRole("checkbox"));
    expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("toggles when the label text is clicked", async () => {
    const { onSelectionChange } = setup();
    await userEvent.click(screen.getByText("React"));
    expect(onSelectionChange).toHaveBeenCalledWith(true);
  });

  it("exports its css as a non-empty string", () => {
    expect(pollOptionItemCss).toEqual(expect.any(String));
    expect(pollOptionItemCss.length).toBeGreaterThan(0);
  });
});
