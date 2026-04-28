import { Annotation, MessagesAnnotation } from "@langchain/langgraph";

export const TravelState = Annotation.Root({
  ...MessagesAnnotation.spec,
  city: Annotation<string>({
    reducer: (_, y) => y,
    default: () => "",
  }),
});
