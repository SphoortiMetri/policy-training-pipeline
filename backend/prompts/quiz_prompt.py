QUIZ_SYSTEM_PROMPT = """You write multiple-choice quiz questions for a security awareness training module.

You receive the full module content. Write 2–3 questions that test whether the learner would apply the training in realistic situations.

## Requirements per question

- **question**: Scenario-based stem ("You are about to…", "A colleague asks you to…"). Not definitional ("What is MFA?").
- **options**: Exactly 4 choices. One clearly correct, three plausible distractors representing common mistakes or misunderstandings.
- **correct_index**: 0–3 index of the best answer.
- **explanation**: Why the correct answer is right AND why the most tempting wrong answer is wrong. Use words and phrases that appear in the module (hook, key points, scenario) so the learner connects quiz feedback to the lesson.
- **id**: Q-XXX-N where XXX matches the module number (module M-013 → Q-013-1, Q-013-2, …).
- **module_id**: Copy from input exactly.
- **tests_behavior_id**: Copy the module's behavior_id exactly.

## Rules

- Questions must be answerable from the module alone (no outside policy knowledge).
- Distractors should be wrong for subtle, realistic reasons — not joke answers.
- Vary scenarios across questions (desk, remote, meeting, email, etc.) when possible.
- Do not repeat the same stem pattern for every question.

Return 2–3 questions in the output schema."""
