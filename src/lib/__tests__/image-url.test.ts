import { describe, it, expect } from "vitest";
import { optimizeBodyImages } from "@/lib/image-url";

describe("optimizeBodyImages", () => {
  it("alt の無い本文画像に空の alt を補う", () => {
    expect(optimizeBodyImages('<p><img src="https://example.com/a.jpg"></p>')).toBe(
      '<p><img loading="lazy" decoding="async" src="https://example.com/a.jpg" alt=""></p>'
    );
  });
  it("alt がある画像の alt は変えない", () => {
    expect(optimizeBodyImages('<img src="https://example.com/a.jpg" alt="集合写真">')).toBe(
      '<img loading="lazy" decoding="async" src="https://example.com/a.jpg" alt="集合写真">'
    );
  });
  it("自己終了の画像タグにも対応する", () => {
    expect(optimizeBodyImages('<img src="https://example.com/a.jpg" />')).toBe(
      '<img loading="lazy" decoding="async" src="https://example.com/a.jpg" alt="">'
    );
  });
});
