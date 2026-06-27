const { Plugin, Notice } = require("obsidian");

module.exports = class TrelloSyncPlugin extends Plugin {
	async onload() {
		this.addRibbonIcon("dice", "Sync Trello", async () => {
			try {
				const jsonFile =
					this.app.vault.getAbstractFileByPath(
						"Data/trello-assigned.json"
					);

				if (!jsonFile) {
					new Notice("Task file not found");
					return;
				}

				const jsonContent =
					await this.app.vault.read(jsonFile);

				const tasks = JSON.parse(jsonContent);

				const pendingTasks = tasks.filter(
					t => t.synced === false
				);

				if (pendingTasks.length === 0) {
					new Notice("No pending tasks");
					return;
				}

				const today =
					new Date().toISOString().split("T")[0];

				const dailyPath =
					`Periodic/Daily/${today}.md`;

				const dailyFile =
					this.app.vault.getAbstractFileByPath(
						dailyPath
					);

				if (!dailyFile) {
					new Notice(
						`Daily note not found: ${dailyPath}`
					);
					return;
				}

				let note =
					await this.app.vault.read(dailyFile);

				if (!note.includes("## Trello")) {
					note += "\n\n## Trello\n";
				}

				let insertText = "";

				for (const task of pendingTasks) {

					const marker =
						`<!-- trello-id: ${task.id} -->`;

					if (note.includes(marker)) {
						continue;
					}

					insertText +=
						`\n- [ ] ${task.title}\n` +
						`${task.url}\n` +
						`${marker}\n`;

					task.synced = true;
				}

				if (insertText) {

					const heading = "## Trello";

					const index =
						note.indexOf(heading);

					if (index !== -1) {

						const insertPos =
							index + heading.length;

						note =
							note.slice(0, insertPos) +
							insertText +
							note.slice(insertPos);
					}

					await this.app.vault.modify(
						dailyFile,
						note
					);

					await this.app.vault.modify(
						jsonFile,
						JSON.stringify(
							tasks,
							null,
							2
						)
					);
				}

				new Notice(
					`Synced ${pendingTasks.length} task(s)`
				);

			} catch (err) {
				console.error(err);
				new Notice("Sync failed");
			}
		});
	}
};