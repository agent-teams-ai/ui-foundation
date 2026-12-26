import { TextField } from "@agent-teams/ui-tamagui";
import { renderToString } from "react-dom/server";
import { TamaguiProvider } from "tamagui";
import Sample, { type SampleProps } from "./Sample";
import { config, stylesInstalled } from "./ui";

export { stylesInstalled };
export const renderPage = (props: SampleProps): string => renderToString(<Sample {...props} />);
export const renderInvalidField = (): string =>
  renderToString(
    <TamaguiProvider config={config} defaultTheme="compactLight">
      <TextField label="Name" value="" onChange={() => {}} error="Required" />
    </TamaguiProvider>,
  );
