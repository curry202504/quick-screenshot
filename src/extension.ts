import * as vscode from 'vscode';
import { ScreenshotRenderer } from './renderer';
import { ClipboardManager } from './clipboard';
import { Config } from './config';

export function activate(context: vscode.ExtensionContext) {
    console.log('Quick Screenshot activated!');

    const config = new Config();
    const renderer = new ScreenshotRenderer(context);
    const clipboard = new ClipboardManager();

    // Command: Capture selected code
    const captureCmd = vscode.commands.registerCommand('quickScreenshot.capture', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor found');
            return;
        }

        const selection = editor.selection;
        const text = editor.document.getText(selection);
        
        if (!text) {
            vscode.window.showInformationMessage('Select some code first!');
            return;
        }

        const languageId = editor.document.languageId;
        const fileName = editor.document.fileName;

        try {
            vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Generating screenshot...',
            }, async () => {
                const imageBuffer = await renderer.render(text, languageId, fileName, config);
                
                if (config.autoCopy) {
                    await clipboard.copy(imageBuffer);
                    vscode.window.showInformationMessage('Screenshot copied to clipboard!');
                }

                // Show preview in new editor tab
                const panel = vscode.window.createWebviewPanel(
                    'quickScreenshot.preview',
                    'Screenshot Preview',
                    vscode.ViewColumn.Beside,
                    { enableScripts: true }
                );

                panel.webview.html = renderer.getPreviewHtml(imageBuffer);
            });
        } catch (err: any) {
            vscode.window.showErrorMessage(`Screenshot failed: ${err.message}`);
        }
    });

    // Command: Save as PNG
    const saveCmd = vscode.commands.registerCommand('quickScreenshot.saveToFile', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        const text = editor.document.getText(editor.selection);
        if (!text) {
            vscode.window.showInformationMessage('Select some code first!');
            return;
        }

        const defaultUri = vscode.Uri.file(
            vscode.workspace.asRelativePath(editor.document.fileName) + '-screenshot.png'
        );

        const uri = await vscode.window.showSaveDialog({
            filters: { 'PNG Images': ['png'] },
            defaultUri,
        });

        if (uri) {
            const imageBuffer = await renderer.render(
                text, 
                editor.document.languageId, 
                editor.document.fileName, 
                config
            );
            await vscode.workspace.fs.writeFile(uri, imageBuffer);
            vscode.window.showInformationMessage(`Saved: ${uri.fsPath}`);
        }
    });

    // Command: Copy to clipboard
    const copyCmd = vscode.commands.registerCommand('quickScreenshot.copyToClipboard', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        const text = editor.document.getText(editor.selection);
        if (!text) {
            vscode.window.showInformationMessage('Select some code first!');
            return;
        }

        const imageBuffer = await renderer.render(
            text, 
            editor.document.languageId, 
            editor.document.fileName, 
            config
        );
        await clipboard.copy(imageBuffer);
        vscode.window.showInformationMessage('Copied to clipboard!');
    });

    context.subscriptions.push(captureCmd, saveCmd, copyCmd);
}

export function deactivate() {}
