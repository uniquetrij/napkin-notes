'use server';

/**
 * @fileOverview Provides AI suggestions for related resources based on the content being typed.
 *
 * - suggestRelatedResources - A function that suggests related resources.
 * - SuggestRelatedResourcesInput - The input type for the suggestRelatedResources function.
 * - SuggestRelatedResourcesOutput - The return type for the suggestRelatedResources function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestRelatedResourcesInputSchema = z.object({
  content: z
    .string()
    .describe('The content being typed by the user in the rich text editor.'),
});
export type SuggestRelatedResourcesInput = z.infer<
  typeof SuggestRelatedResourcesInputSchema
>;

const SuggestRelatedResourcesOutputSchema = z.object({
  resources: z
    .array(z.string())
    .describe('An array of related resource links or suggestions.'),
});
export type SuggestRelatedResourcesOutput = z.infer<
  typeof SuggestRelatedResourcesOutputSchema
>;

export async function suggestRelatedResources(
  input: SuggestRelatedResourcesInput
): Promise<SuggestRelatedResourcesOutput> {
  return suggestRelatedResourcesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestRelatedResourcesPrompt',
  input: {schema: SuggestRelatedResourcesInputSchema},
  output: {schema: SuggestRelatedResourcesOutputSchema},
  prompt: `You are an AI assistant that suggests related resources based on the content being typed by the user.

  Content: {{{content}}}

  Please provide an array of related resource links or suggestions that would enrich the user's writing and provide additional context for their readers.`,
});

const suggestRelatedResourcesFlow = ai.defineFlow(
  {
    name: 'suggestRelatedResourcesFlow',
    inputSchema: SuggestRelatedResourcesInputSchema,
    outputSchema: SuggestRelatedResourcesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
