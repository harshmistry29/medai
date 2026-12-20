export const escapeHtml = (str) =>
    String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

/**
 * Lightweight XSS-safe Markdown-to-HTML formatter for MediBot and clinical reports.
 */
export const renderSafeMarkdown = (text) => {
    if (!text) return '';
    let html = escapeHtml(text).replace(/^ANSWER:\s*/i, '');

    // Inline code
    html = html.replace(/`([^`\n]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-[var(--bg-accent)] text-[var(--accent)] text-[0.85em] font-mono">$1</code>');

    // Headings
    html = html.replace(/^### (.*$)/gim, '<h4 class="text-sm font-black text-[var(--text-main)] mt-4 mb-1.5 uppercase tracking-wide border-l-4 border-[var(--accent)] pl-2.5">$1</h4>');
    html = html.replace(/^## (.*$)/gim, '<h3 class="text-base font-black text-[var(--accent)] mt-5 mb-2 uppercase">$1</h3>');
    html = html.replace(/^# (.*$)/gim, '<h2 class="text-lg font-black text-[var(--text-main)] mt-5 mb-2">$1</h2>');

    // Bold & italic
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-[var(--text-main)]">$1</strong>');
    html = html.replace(/\*(?!\s)(.*?)(?<!\s)\*/g, '<em>$1</em>');

    // Bullet lists & numbered lists
    html = html.replace(/^\s*[-*]\s+(.*$)/gim, '<li class="ml-4 list-disc mb-1">$1</li>');
    html = html.replace(/^\s*\d+\.\s+(.*$)/gim, '<li class="ml-4 list-decimal mb-1">$1</li>');

    // Paragraphs & line breaks
    html = html.replace(/\n{2,}/g, '</p><p class="mb-2 leading-relaxed">');
    html = html.replace(/\n/g, '<br />');

    return `<p class="mb-2 leading-relaxed">${html}</p>`;
};
