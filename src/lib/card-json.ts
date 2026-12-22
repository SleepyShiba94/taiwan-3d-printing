// Renders cards at build time into the JSON that FilterBar loads, so a list has one template whether it is in the page or not.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
type Component = Parameters<AstroContainer['renderToString']>[0];

export async function cardJson<T>(component: Component, items: T[], view: (item: T) => { props: Record<string, unknown>; d: Record<string, string>; k?: string }) {
  const container = await AstroContainer.create(); const out: { d: Record<string, string>; k: string; h: string }[] = [];
  for (const item of items) {
    const { props, d, k } = view(item); const html = (await container.renderToString(component, { props })).replace(/<!--[\s\S]*?-->|<!DOCTYPE html>/gi, '').replace(/ data-astro-[\w-]+(="[^"]*")?/g, '').replace(/>\s+</g, '><').trim();
    out.push({ d, k: `${html.replace(/<[^>]+>/g, ' ')} ${k ?? ''}`.replace(/\s+/g, ' ').toLocaleLowerCase('zh-Hant-TW'), h: html });
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
