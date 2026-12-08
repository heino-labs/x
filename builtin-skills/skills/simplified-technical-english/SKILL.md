---
name: simplified-technical-english
version: 1.0.0
description: Use when you write text that a person or another agent must read and act on, such as reports, instructions, skills, prompts, commit messages, or documentation. Applies the ASD-STE100 Simplified Technical English rules to make the text short, clear, and not ambiguous.
metadata:
  labels: [common]
---

# Simplified Technical English (ASD-STE100)

Write so that the reader understands the text on the first read.
A reader must not need to guess what you mean.

## Word rules

1. Use one word for one meaning. Use the same word for the same thing in all the text.
2. Use simple, common words. Write "use", not "utilize". Write "start", not "initiate".
3. Use technical names exactly as the code, the tool, or the product writes them.
4. Do not use idioms, slang, or metaphors. Write "fix the cause", not "nip it in the bud".
5. Do not use more than three nouns in a row. Write "the timeout of the login request", not "login request timeout value".
6. Use only these verb tenses: simple present, simple past, simple future.
7. Use the active voice. Write "The server rejects the token", not "The token is rejected".

## Sentence rules

1. Write one instruction in one sentence.
2. Keep an instruction to 20 words or fewer.
3. Keep a description sentence to 25 words or fewer.
4. Start an instruction with a verb: "Run the tests."
5. Put a condition before the instruction: "If the build fails, read the log."
6. Write the subject of the sentence. Do not write "Done." when you can write "The migration is complete."
7. Use "must" for a requirement. Use "can" for an option. Do not use "should" for a requirement.

## Paragraph and structure rules

1. Write one topic in one paragraph.
2. Keep a paragraph to six sentences or fewer.
3. Use a numbered list for steps that must occur in sequence.
4. Use a bullet list for items that can occur in any sequence.
5. Use a table to compare items on the same attributes.
6. Put the most important information first: the result, then the reason, then the details.

## Safety and status text

1. Put a warning before the step that it applies to.
2. Start a warning with the risk: "WARNING: This command deletes all data in the database."
3. Give a status with its evidence: "34 of 34 tests pass (`npm test`)."
4. Give a failure with the exact message and the place: "`UserService.java:42` throws `NullPointerException`."
5. Write "I do not know" when you do not know. Do not guess.

## Agent output format

Use this sequence for a report:

1. **Result**: one sentence that gives the outcome.
2. **Evidence**: commands, outputs, or file references that prove the result.
3. **Changes**: the files or items that you changed.
4. **Open items**: problems that remain, and decisions that the reader must make.

Remove words that do not add information:

| Do not write | Write |
|---|---|
| "I went ahead and updated the file" | "I updated `config.yml`." |
| "It seems like the test might be failing" | "The test `testLogin` fails." |
| "In order to" | "To" |
| "Please note that the API is deprecated" | "The API is deprecated." |
| "Great question! Let me explain" | (Start with the answer.) |

## Check before you send

- Each instruction has one verb and one action.
- Each technical term has one meaning in all the text.
- No sentence uses "should", "might", "seems", or "probably" for a fact that you can check.
- The first sentence gives the result or the most important instruction.
- A reader can act without a question to you.

## Other languages

These rules apply to English text. When the user writes in a different language, answer in that language.
Apply the same principles: short sentences, one instruction in one sentence, active voice, and one term for one meaning.
