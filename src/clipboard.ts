import * as vscode from 'vscode';

export class ClipboardManager {
    async copy(imageBuffer: Uint8Array): Promise<void> {
        // Convert to base64 data URL for clipboard
        const base64 = Buffer.from(imageBuffer).toString('base64');
        const htmlContent = `<img src="data:image/png;base64,${base64}" />`;
        
        await vscode.env.clipboard.writeText(htmlContent);
    }
}
