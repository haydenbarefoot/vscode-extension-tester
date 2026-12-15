/**
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License", destination); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *      https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import * as path from 'node:path';
import { expect } from 'chai';
import { afterEach, beforeEach, EditorView, TextEditor, VSBrowser, Workbench } from 'vscode-extension-tester';
import { waitFor } from '../testUtils';

describe('QuickFixMenu', function () {
	this.timeout(30000);
	let editor: TextEditor;

	beforeEach(async function () {
		await VSBrowser.instance.openResources(path.resolve(__dirname, '..', '..', '..', 'resources', 'quick-fix.txt'));
		const view = new EditorView();
		await waitFor(async () => (await view.getOpenEditorTitles()).includes('quick-fix.txt'), {
			timeout: 10000,
			message: 'Quick Fix fixture did not open',
		});
		editor = (await view.openEditor('quick-fix.txt')) as TextEditor;
		await editor.moveCursor(1, 1);
	});

	afterEach(async function () {
		if (await editor.isDirty()) {
			await new Workbench().executeCommand('File: Revert File');
			await waitFor(async () => !(await editor.isDirty()), { timeout: 5000, message: 'Quick Fix fixture stayed dirty' });
		}
		await new EditorView().closeEditor('quick-fix.txt');
	});

	it('lists actions, matches exact titles and dismisses without editing', async function () {
		const menu = await editor.openQuickFix();
		try {
			const titles = await Promise.all((await menu.getItems()).map((item) => item.getLabel()));
			expect(titles).to.include.members(['First fix', 'Second fix']);
			expect(await menu.getItem('First')).to.be.undefined;
		} finally {
			await menu.close();
		}
		expect((await editor.getText()).trim()).to.equal('Original text');
	});

	it('clicks the second action instead of accepting the focused first action', async function () {
		const menu = await editor.openQuickFix();
		const items = await menu.getItems();
		expect(await items[0].getLabel()).to.equal('First fix');
		const second = await menu.getItem('Second fix');
		expect(second).to.exist;
		await second!.select();
		await waitFor(() => editor.isDirty(), { timeout: 5000, message: 'Quick Fix did not edit the document' });
		expect((await editor.getText()).trim()).to.equal('Second fix');
	});
});
