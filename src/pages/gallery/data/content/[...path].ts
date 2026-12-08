/**
 * 미술관 페이지가 읽는 프로젝트, 분석서 md 원문을 빌드 때 그대로 내보낸다.
 * 예: src/content/projects/axis7.md → /portfolio/gallery/data/content/projects/axis7.md
 * 원본은 src/content 하나다. 따로 복사해 두지 않는다.
 */
import type { APIRoute } from 'astro';

export function getStaticPaths() {
  const files = import.meta.glob('/src/content/{projects,analyses}/**/*.md', {
    query: '?raw',
    import: 'default',
    eager: true,
  }) as Record<string, string>;
  return Object.entries(files).map(([file, raw]) => ({
    params: { path: file.replace('/src/content/', '') },
    props: { raw },
  }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(props.raw as string, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
