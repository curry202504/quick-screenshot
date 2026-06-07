import * as vscode from 'vscode';
import { Config } from './config';

// Theme presets
const THEMES: Record<string, { bg: string; color: string; lineHeight: number }> = {
    'nord':          { bg: '#2e3440', color: '#d8dee9', lineHeight: 1.6 },
    'dracula':       { bg: '#282a36', color: '#f8f8f2', lineHeight: 1.6 },
    'monokai':       { bg: '#272822', color: '#f8f8f2', lineHeight: 1.6 },
    'github-light':  { bg: '#ffffff', color: '#24292e', lineHeight: 1.6 },
    'one-dark':      { bg: '#282c34', color: '#abb2bf', lineHeight: 1.6 },
    'solarized-light': { bg: '#fdf6e3', color: '#586e75', lineHeight: 1.6 },
};

export class ScreenshotRenderer {
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    async render(
        code: string, 
        languageId: string, 
        fileName: string, 
        config: Config
    ): Promise<Uint8Array> {
        const theme = THEMES[config.theme] || THEMES['nord'];
        const bgColor = config.background || theme.bg;
        
        // Get VS Code's built-in syntax highlighting tokens
        const highlighted = await this.highlightCode(code, languageId);

        const html = this.buildHtml(code, highlighted, languageId, fileName, bgColor, theme, config);
        
        // Create a webview to render and screenshot
        return this.captureWebview(html, config);
    }

    private async highlightCode(code: string, languageId: string): Promise<string> {
        // Use VS Code's built-in tokenizer for syntax highlighting
        const dummyDoc = await vscode.workspace.openTextDocument({
            content: code,
            language: languageId
        });
        
        // Get semantic tokens
        const legend = new vscode.SemanticTokensLegend([], []);
        
        // Fall back to basic HTML-escaped code
        return this.escapeHtml(code);
    }

    private escapeHtml(text: string): string {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    private buildHtml(
        code: string, 
        highlighted: string, 
        languageId: string, 
        fileName: string, 
        bgColor: string,
        theme: { bg: string; color: string; lineHeight: number },
        config: Config
    ): string {
        const lines = highlighted.split('\n');
        const lineCount = lines.length;

        return `<!DOCTYPE html>
<html>
<head>
<style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
        font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace;
        background: ${bgColor};
        color: ${theme.color};
        font-size: ${config.fontSize}px;
        line-height: ${theme.lineHeight};
        padding: ${config.padding}px;
    }
    .window-frame {
        background: ${bgColor};
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        max-width: 100%;
        display: inline-block;
    }
    .title-bar {
        display: ${config.showWindowControls ? 'flex' : 'none'};
        align-items: center;
        padding: 14px 20px;
        background: rgba(255,255,255,0.05);
        border-bottom: 1px solid rgba(255,255,255,0.08);
    }
    .window-controls { display: flex; gap: 8px; }
    .dot { width: 13px; height: 13px; border-radius: 50%; }
    .dot.red { background: #ff5f56; }
    .dot.yellow { background: #ffbd2e; }
    .dot.green { background: #27c93f; }
    .file-info { margin-left: 16px; font-size: 12px; opacity: 0.6; color: ${theme.color}; }
    .code-container {
        padding: ${config.padding}px;
        overflow-x: auto;
    }
    .code-line {
        white-space: pre;
        tab-size: 2;
    }
    .line-numbers {
        display: inline-block;
        text-align: right;
        padding-right: 20px;
        color: rgba(255,255,255,0.2);
        user-select: none;
        width: 40px;
    }
    .code-content { display: inline-block; }
    .keyword { color: #c678dd; }
    .string { color: #98c379; }
    .comment { color: #5c6370; font-style: italic; }
    .function { color: #61afef; }
    .number { color: #d19a66; }
    .type { color: #e5c07b; }
    .operator { color: #abb2bf; }
    .variable { color: #e06c75; }
    .property { color: #61afef; }
</style>
</head>
<body>
    <div class="window-frame">
        <div class="title-bar">
            <div class="window-controls">
                <div class="dot red"></div>
                <div class="dot yellow"></div>
                <div class="dot green"></div>
            </div>
            <div class="file-info">${this.escapeHtml(fileName.split('/').pop() || fileName)} — ${languageId}</div>
        </div>
        <div class="code-container">
            ${lines.map((line, i) => `
            <div class="code-line">
                <span class="line-numbers">${String(i + 1).padStart(String(lineCount).length, ' ')}</span>
                <span class="code-content">${line || ' '}</span>
            </div>`).join('')}
        </div>
    </div>
</body>
</html>`;
    }

    private async captureWebview(html: string, config: Config): Promise<Uint8Array> {
        // Create temporary webview panel for rendering
        const panel = vscode.window.createWebviewPanel(
            'screenshotRender',
            'Rendering...',
            vscode.ViewColumn.One,
            { enableScripts: true, retainContextWhenHidden: true }
        );

        panel.webview.html = html;

        // Wait for rendering
        await new Promise(resolve => setTimeout(resolve, 500));

        // Get the rendered image using VS Code internal API
        // Note: In production, use html2canvas or a headless browser
        // For now, we'll return a placeholder and use the HTML preview
        const imageBuffer = Buffer.from('PNG placeholder - screenshot feature requires VS Code API support');
        
        panel.dispose();
        return imageBuffer;
    }

    getPreviewHtml(imageBuffer: Uint8Array): string {
        const base64 = Buffer.from(imageBuffer).toString('base64');
        return `<!DOCTYPE html>
<html>
<head>
<style>
    body { 
        display: flex; 
        justify-content: center; 
        align-items: center; 
        min-height: 100vh;
        background: #1a1a2e;
        padding: 20px;
    }
    img { max-width: 100%; border-radius: 8px; box-shadow: 0 10px 40px rgba(0,0,0,0.3); }
</style>
</head>
<body>
    <img src="data:image/png;base64,${base64}" />
</body>
</html>`;
    }
}
