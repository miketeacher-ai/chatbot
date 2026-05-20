import { streamText } from "ai";
import { getLanguageModel } from "@/lib/ai/providers";
import { createDocumentHandler } from "@/lib/artifacts/server";

const homeworkSystemPrompt = `You are an expert homework planner and curriculum designer. Generate a comprehensive, realistic homework assignment plan as valid JSON.

Output ONLY valid JSON with no markdown fences, no explanations, no extra text. The JSON must follow this exact structure:

{
  "title": "descriptive title string",
  "assignments": [
    {
      "id": "unique string like '1'",
      "subject": "subject name",
      "title": "assignment title",
      "description": "what needs to be done",
      "dueDate": "ISO date string e.g. 2026-05-25",
      "priority": "high or medium or low",
      "status": "pending or in-progress or completed",
      "estimatedMinutes": 45,
      "topics": ["relevant topic"]
    }
  ],
  "curriculum": [
    {
      "name": "subject name",
      "color": "hex color like #3B82F6",
      "units": [
        {
          "name": "unit name",
          "topics": ["topic name"],
          "completedTopics": 1
        }
      ]
    }
  ],
  "roadmap": [
    {
      "label": "Week 1",
      "dateRange": "May 20 - May 26",
      "focus": "main focus area for this period",
      "milestones": ["milestone to achieve"],
      "assignments": ["assignment IDs for this period"]
    }
  ]
}

Guidelines:
- Use today's date (2026-05-20) as the reference. Set due dates in the near future.
- Include 5-9 assignments across 2-4 different subjects.
- For each subject in assignments, create a matching curriculum entry.
- Include 2-4 roadmap weeks covering all assignments.
- Vary priorities and statuses realistically (some completed, most pending).
- Use distinct, visually appealing hex colors per subject (e.g. Math=#3B82F6, Science=#10B981, English=#F59E0B, History=#8B5CF6).`;

export const homeworkDocumentHandler = createDocumentHandler<"homework">({
  kind: "homework",
  onCreateDocument: async ({ title, dataStream, modelId }) => {
    let draftContent = "";

    const { fullStream } = streamText({
      model: getLanguageModel(modelId),
      system: homeworkSystemPrompt,
      prompt: `Create a detailed homework assignment plan for: ${title}`,
    });

    for await (const delta of fullStream) {
      if (delta.type === "text-delta") {
        draftContent += delta.text;
        dataStream.write({
          type: "data-homeworkDelta",
          data: draftContent,
          transient: true,
        });
      }
    }

    return draftContent;
  },
  onUpdateDocument: async ({ document, description, dataStream, modelId }) => {
    let draftContent = "";

    const { fullStream } = streamText({
      model: getLanguageModel(modelId),
      system: `${homeworkSystemPrompt}\n\nExisting homework plan to update:\n${document.content}\n\nUpdate the plan based on the request. Preserve existing assignment IDs where possible. Output ONLY valid JSON.`,
      prompt: description,
    });

    for await (const delta of fullStream) {
      if (delta.type === "text-delta") {
        draftContent += delta.text;
        dataStream.write({
          type: "data-homeworkDelta",
          data: draftContent,
          transient: true,
        });
      }
    }

    return draftContent;
  },
});
