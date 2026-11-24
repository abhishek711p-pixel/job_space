import { z } from "zod";

// Plain messages for any rule that doesn't set its own, so a form never shows
// "Too small: expected string to have >=1 characters".
z.config({
  customError: (issue) => {
    const min = Number(issue.minimum);
    switch (issue.code) {
      case "too_small":
        if (issue.origin === "string")
          return min <= 1 ? "Fill this in" : `Use at least ${min} characters`;
        if (issue.origin === "array") return min <= 1 ? "Add at least one" : `Add at least ${min}`;
        return `Enter ${min} or more`;
      case "too_big":
        if (issue.origin === "string") return `Keep it under ${issue.maximum} characters`;
        if (issue.origin === "array") return `Up to ${issue.maximum}`;
        return `Enter ${issue.maximum} or less`;
      case "invalid_type":
        return issue.input === undefined || issue.input === null
          ? "Fill this in"
          : "Check this value";
      case "invalid_format":
        if (issue.format === "email") return "Enter a valid email address";
        if (issue.format === "url") return "Enter a full link, starting with https://";
        return "Check this value";
      case "invalid_value":
        return "Choose one of the options";
      default:
        return undefined;
    }
  },
});
