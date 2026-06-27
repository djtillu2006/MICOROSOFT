
# Agentic Explanation Validator

A hackathon-grade prototype demonstrating an **Agentic Workflow** using Gemini 3 for complex reasoning tasks.

## Why Agentic?
A single LLM prompt often struggles with the cognitive load of combining extraction, semantic validation, logic comparison, and formatting in one pass. By decomposing the task into a pipeline of specialized agents, we achieve:
1.  **Higher Accuracy**: Each agent focuses on one domain (e.g., semantic validation).
2.  **Deterministic Logic**: We use code (Agent 3) for deterministic comparison where LLMs might hallucinate.
3.  **Auditability**: Users can see the output of each stage of the reasoning process.

## The Pipeline
1.  **Extraction Agent (Gemini 3)**: Parses messy employee notes into structured JSON `[{item, reason}]`.
2.  **Validation Agent (Gemini 3)**: Evaluates if the reason is meaningful or "slacker" feedback (e.g., 'meh', 'idk').
3.  **Comparison Agent (Logic)**: Intersects the validated data with the master list of missing items to find gaps.
4.  **Formatter Agent (Gemini 3)**: Transforms the final list into a professional, human-readable report.

## Tech Stack
- **React + TypeScript**: For the high-fidelity dashboard.
- **Tailwind CSS**: Modern UI/UX.
- **@google/genai (Gemini 3)**: State-of-the-art reasoning model.

## Running Locally
1. Ensure you have an API key for Google Gemini.
2. The environment must provide `process.env.API_KEY`.
3. Install dependencies: `npm install`.
4. Run the app: `npm start`.

## Example Demo Validation
**Input Notes**:
Ham: Old
Cheese: Meh
Milk: Out of stock

**Missing Items**:
Ham, Cheese, Milk, Butter

**Output**:
Cheese - No explanation
Butter - No explanation
