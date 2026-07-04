/**
 * Combines a message body with an optional Zoom / payment link footer into the
 * final WhatsApp-ready text. Pure function (no side effects) so it's trivial to
 * reason about and test.
 *
 *   body + "\n\n" + "📹 Zoom link: ..." + "\n" + "💳 Payment link: ..."
 *
 * Missing links are simply skipped; if there are none, the body is returned
 * unchanged.
 */
export function composeFinalMessage(
  body: string,
  zoomLink: string,
  paymentLink: string
): string {
  const footerLines: string[] = [];
  if (zoomLink.trim()) footerLines.push(`📹 Zoom link: ${zoomLink.trim()}`);
  if (paymentLink.trim())
    footerLines.push(`💳 Payment link: ${paymentLink.trim()}`);

  const trimmedBody = body.trim();
  if (footerLines.length === 0) return trimmedBody;
  return `${trimmedBody}\n\n${footerLines.join("\n")}`;
}
