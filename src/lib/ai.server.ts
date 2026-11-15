import { generateResponse } from "@lovable.dev/ai-gateway";

const MODEL = "openai/gpt-6-astra" as const;

function textOf(r: unknown): string {
  const res = r as { output_text?: string; output?: Array<{ type: string; content?: Array<{ type: string; text?: string }> }> };
  if (res.output_text) return res.output_text;
  return (res.output ?? [])
    .filter((o) => o.type === "message")
    .flatMap((o) => o.content ?? [])
    .filter((c) => c.type === "output_text")
    .map((c) => c.text ?? "")
    .join("\n");
}

export async function aiText(input: string, opts: { webSearch?: boolean; instructions?: string } = {}) {
  const r = await generateResponse({
    model: MODEL,
    instructions: opts.instructions,
    input,
    ...(opts.webSearch ? { tools: [{ type: "web_search" }] } : {}),
  } as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  return textOf(r);
}

export async function aiJson<T>(input: string, name: string, schema: Record<string, unknown>, instructions?: string): Promise<T> {
  const r = await generateResponse({
    model: MODEL,
    instructions,
    input,
    text: { format: { type: "json_schema", name, schema, strict: true } },
  } as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  return JSON.parse(textOf(r)) as T;
}
