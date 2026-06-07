import * as vscode from 'vscode';

export class Config {
    get theme(): string {
        return vscode.workspace.getConfiguration('quickScreenshot').get('theme', 'nord');
    }

    get background(): string {
        return vscode.workspace.getConfiguration('quickScreenshot').get('background', '#2e3440');
    }

    get showWindowControls(): boolean {
        return vscode.workspace.getConfiguration('quickScreenshot').get('showWindowControls', true);
    }

    get padding(): number {
        return vscode.workspace.getConfiguration('quickScreenshot').get('padding', 32);
    }

    get fontSize(): number {
        return vscode.workspace.getConfiguration('quickScreenshot').get('fontSize', 14);
    }

    get autoCopy(): boolean {
        return vscode.workspace.getConfiguration('quickScreenshot').get('autoCopy', true);
    }
}
