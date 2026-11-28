/**
 * 문구 안의 **굵게** 표시를 <strong> 으로 바꾼다. 나머지 글자는 HTML 이스케이프한다.
 * 웹 편집기에서도 같은 표시로 핵심 구절을 고를 수 있다.
 */
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function emph(text: string | undefined | null): string {
  return esc(String(text ?? '')).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}
