/**
 * 미술관 페이지(public/gallery/index.html)가 읽는 사이트 문구.
 * 원본은 src/data/site.json 하나다. 웹 편집기에서 고치면 두 사이트에 같이 반영된다.
 */
import site from '../../../data/site.json';

export function GET() {
  return new Response(JSON.stringify(site), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
