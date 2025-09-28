// src/ai/flows/suggest-contextual-formatting.ts
'use server';

/**
 * @fileOverview This file defines a Genkit flow for suggesting contextual formatting options based on the user's input.
 *
 * The flow takes text input and returns a list of suggested formatting options to improve readability.
 * - suggestContextualFormatting - A function that takes text as input and returns formatting suggestions.
 * - SuggestContextualFormattingInput - The input type for the suggestContextualFormatting function.
 * - SuggestContextualFormattingOutput - The output type for the suggestContextualFormatting function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestContextualFormattingInputSchema = z.object({
  text: z.string().describe('The text content to analyze for formatting suggestions.'),
});
export type SuggestContextualFormattingInput = z.infer<typeof SuggestContextualFormattingInputSchema>;

const SuggestContextualFormattingOutputSchema = z.object({
  suggestions: z
    .array(z.string())
    .describe('An array of suggested formatting options (e.g., headers, bullet points, quotes).'),
});
export type SuggestContextualFormattingOutput = z.infer<typeof SuggestContextualFormattingOutputSchema>;

export async function suggestContextualFormatting(
  input: SuggestContextualFormattingInput
): Promise<SuggestContextualFormattingOutput> {
  return suggestContextualFormattingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestContextualFormattingPrompt',
  input: {schema: SuggestContextualFormattingInputSchema},
  output: {schema: SuggestContextualFormattingOutputSchema},
  prompt: `You are a writing assistant that suggests formatting options for a given text.

  Analyze the following text and provide a list of formatting suggestions to improve its readability and structure.
  Suggestions may include using headers, bullet points, quotes, or other formatting elements.

  Text: {{{text}}}

  Format your response as a JSON array of strings.`,
});

const suggestContextualFormattingFlow = ai.defineFlow(
  {
    name: 'suggestContextualFormattingFlow',
    inputSchema: SuggestContextualFormattingInputSchema,
    outputSchema: SuggestContextualFormattingOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
