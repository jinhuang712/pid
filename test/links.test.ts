import { describe, expect, it } from "vitest";
import { collapseLinks, expandLinks, linkDisplay } from "../src/renderer/links";

const long = "https://tracker.example.com/web-team/open_tickets/homepage";

describe("linkDisplay", () => {
  it("keeps a short path whole and squeezes a long one to its last segment", () => {
    expect(linkDisplay("https://www.example.com/docs")).toBe("🔗example.com/docs");
    expect(linkDisplay(long)).toBe("🔗tracker.example.com/…/homepage");
    expect(linkDisplay("https://a.dev/?q=1#x")).toBe("🔗a.dev");
  });
});

describe("collapseLinks", () => {
  it("folds a URL only once whitespace follows it, and moves the caret with it", () => {
    const typing = collapseLinks(`see ${long}`, [], { caret: 4 + long.length });
    expect(typing.text).toBe(`see ${long}`);
    expect(typing.added).toEqual([]);

    const left = collapseLinks(`see ${long} ok`, [], { caret: 4 + long.length + 1 });
    expect(left.text).toBe("see 🔗tracker.example.com/…/homepage ok");
    expect(left.caret).toBe("see 🔗tracker.example.com/…/homepage ".length);
    expect(left.added).toEqual([{ display: "🔗tracker.example.com/…/homepage", href: long }]);
  });

  it("folds everything in a paste", () => {
    const r = collapseLinks(`${long}\nand https://a.dev/x`, [], { all: true });
    expect(r.text).toBe("🔗tracker.example.com/…/homepage\nand 🔗a.dev/x");
    expect(r.added.map((l) => l.href)).toEqual([long, "https://a.dev/x"]);
  });

  /** A URL may carry "$&" or "$$", which `String.replace` would expand from a replacement string. */
  it("puts a URL back byte for byte, whatever it contains", () => {
    const odd = "https://example.com/s?q=$&r=$$";
    const folded = collapseLinks(`see ${odd} ok`, [], {});

    expect(folded.added[0]?.href).toBe(odd);
    expect(expandLinks(folded.text, folded.added).text).toBe(`see ${odd} ok`);
  });

  it("does not report a link that is already known, and leaves an ambiguous one raw", () => {
    const known = [{ display: "🔗a.dev/x", href: "https://a.dev/x" }];
    const same = collapseLinks("https://a.dev/x ", known);
    expect(same.text).toBe("🔗a.dev/x ");
    expect(same.added).toEqual([]);
    const clash = collapseLinks("https://a.dev/x?other=1 ", known);
    expect(clash.text).toBe("https://a.dev/x?other=1 ");
    expect(clash.added).toEqual([]);
  });
});

describe("expandLinks", () => {
  it("puts the hrefs back and reports which were used", () => {
    const links = [
      { display: "🔗a.dev/x", href: "https://a.dev/x" },
      { display: "🔗a.dev/xy", href: "https://a.dev/xy" },
      { display: "🔗gone.dev", href: "https://gone.dev" },
    ];
    const r = expandLinks("open 🔗a.dev/xy then 🔗a.dev/x", links);
    expect(r.text).toBe("open https://a.dev/xy then https://a.dev/x");
    expect(r.used.map((l) => l.display)).toEqual(["🔗a.dev/x", "🔗a.dev/xy"]);
  });
});
