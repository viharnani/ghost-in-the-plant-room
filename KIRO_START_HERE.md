# Start here (for Vn, in Kiro)

1. Open this folder in Kiro (File → Open Folder).
2. Kiro panel → **Specs** → open `ghost-plant-room` → `tasks.md`.
3. Click **Start task** on task 1. When it finishes and tests pass, continue with the next task
   (or use "Run all tasks" if your Kiro version offers it).
4. The hooks in `.kiro/hooks/` run tests and type-checks automatically on save. Let the agent fix failures.
5. After each task: `git add -A && git commit -m "task N: <what>" && git push`
6. Send Claude a message when tasks 3–6 are done (domain logic) and again after task 7 (UI).
