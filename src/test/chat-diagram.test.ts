import { describe, expect, it } from "vitest";
import { parseDiagramData } from "@/lib/diagramContent";
import { extractParts } from "@/components/ChatMarkdown";

describe("science diagram rendering", () => {
  it("parses a complete diagram", () => {
    const diagram = parseDiagramData('{"title":"آلية الانقسام","direction":"TB","nodes":[{"id":"1","label":"تضاعف الصبغيات"},{"id":"2","label":"انفصال الكروماتيدات"}],"edges":[{"from":"1","to":"2","label":"ثم"}]}');

    expect(diagram?.title).toBe("آلية الانقسام");
    expect(diagram?.nodes).toHaveLength(2);
    expect(diagram?.edges[0]).toEqual({ from: "1", to: "2", label: "ثم" });
  });

  it("repairs trailing commas instead of exposing code", () => {
    const diagram = parseDiagramData('{"title":"التنفس الخلوي","nodes":[{"id":"1","label":"الغلوكوز",},{"id":"2","label":"ATP",},],"edges":[{"from":"1","to":"2",},],}');

    expect(diagram?.nodes.map((node) => node.label)).toEqual(["الغلوكوز", "ATP"]);
    expect(diagram?.edges).toHaveLength(1);
  });

  it("recovers complete stages when the final JSON is truncated", () => {
    const diagram = parseDiagramData('{"title":"آلية الحدوث","nodes":[{"id":"1","label":"الطور التمهيدي"},{"id":"2","label":"الطور الاستوائي"}],"edges":[{"from":"1","to":"2","label":"يليه"},');

    expect(diagram?.nodes).toHaveLength(2);
    expect(diagram?.edges[0]?.label).toBe("يليه");
  });

  it("never returns malformed diagram JSON as visible Markdown", () => {
    const parts = extractParts('قبل المخطط\n```diagram\n{"title":"مخطط ناقص","nodes":[{"id":"1",\n```\nبعد المخطط');

    expect(parts.some((part) => part.type === "diagram-error")).toBe(true);
    expect(parts.filter((part) => part.type === "text").map((part) => part.value).join(" ").replace(/\s+/g, " ").trim()).toBe("قبل المخطط بعد المخطط");
    expect(parts.some((part) => part.type === "text" && String(part.value).includes('"id"'))).toBe(false);
  });

  it("hides an unclosed diagram block while its data is incomplete", () => {
    const parts = extractParts('شرح الآلية\n```diagram\n{"title":"مخطط","nodes":[');

    expect(parts).toHaveLength(2);
    expect(parts[1].type).toBe("diagram-error");
  });
});
