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

import { error, Key, WebElement } from 'selenium-webdriver';
import { Menu } from '../menu/Menu';
import { MenuItem } from '../menu/MenuItem';

/** The Quick Fix popup opened from a text editor. */
export class QuickFixMenu extends Menu {
	/** The action widget is an overlay and can be outside the editor element. */
	static async waitForOpen(timeout: number): Promise<QuickFixMenu> {
		const locators = QuickFixMenu.locators.QuickFixMenu;
		const menu = await QuickFixMenu.driver.wait(
			async () => {
				for (const widget of await QuickFixMenu.driver.findElements(locators.constructor)) {
					try {
						if ((await widget.isDisplayed()) && (await widget.findElements(locators.item)).length) {
							return new QuickFixMenu(widget);
						}
					} catch (err) {
						if (!(err instanceof error.StaleElementReferenceError)) {
							throw err;
						}
					}
				}
				return undefined;
			},
			timeout,
			'No Quick Fix actions appeared at the cursor',
		);
		// WebDriver.wait only resolves for a truthy result.
		return menu!;
	}

	/** Get the enabled actions currently rendered, excluding group headings. */
	async getItems(): Promise<QuickFixItem[]> {
		const rows = await this.findElements(QuickFixMenu.locators.QuickFixMenu.item);
		return rows.map((row) => new QuickFixItem(row, this));
	}

	/** Find a rendered action by its exact title. */
	async getItem(name: string): Promise<QuickFixItem | undefined> {
		for (const item of await this.getItems()) {
			if ((await item.getLabel()) === name) {
				return item;
			}
		}
		return undefined;
	}

	/** Dismiss the menu without applying a fix. */
	async close(): Promise<void> {
		await this.getDriver().actions().sendKeys(Key.ESCAPE).perform();
		await this.getDriver().wait(async () => {
			try {
				return !(await this.isDisplayed());
			} catch (err) {
				if (err instanceof error.StaleElementReferenceError) {
					return true;
				}
				throw err;
			}
		}, 5000);
	}
}

/** A selectable code action in the Quick Fix menu. */
export class QuickFixItem extends MenuItem {
	constructor(row: WebElement, parent: QuickFixMenu) {
		super(row, parent);
		this.parent = parent;
	}

	async getLabel(): Promise<string> {
		return this.findElement(QuickFixItem.locators.QuickFixMenu.label).getText();
	}
}
