import data from "./geography.json" with { type: "json" };
import type { Question } from "../engine.ts";
export const { topics, chapter } = data;
export const bank: Question[] = data.questions.map((q) => ({
  ...q,
  topic: topics[q.topic],
}));
export const sections: Record<string, string[]> = {
  Geography: [
    chapter,
    "Forest and Wildlife Resources",
    "Water Resources",
    "Agriculture",
    "Minerals and Energy Resources",
    "Manufacturing Industries",
    "Lifelines of National Economy · Map work only",
  ],
  History: [
    "The Rise of Nationalism in Europe",
    "Nationalism in India",
    "The Making of a Global World · Board sections 1–1.3",
    "The Age of Industrialisation · Periodic assessment only",
    "Print Culture and the Modern World",
  ],
  "Political Science": [
    "Power-sharing",
    "Federalism",
    "Gender, Religion and Caste",
    "Political Parties",
    "Outcomes of Democracy",
  ],
  Economics: [
    "Development",
    "Sectors of the Indian Economy",
    "Money and Credit",
    "Globalisation and the Indian Economy · Meaning and enabling factors",
    "Consumer Rights · Project only",
  ],
};
