import { renderToString } from "react-dom/server";
import { TamaguiProvider } from "tamagui";
import { TextField } from "ui-form-dialog-experiment";
import Sample, { type SampleProps } from "./Sample";
import { config } from "./tamagui.config";

export const renderPage = (props: SampleProps): string => renderToString(<Sample {...props} />);
export const renderInvalidField = (): string => renderToString(
  <TamaguiProvider config={config} disableInjectCSS defaultTheme="fixtureLight">
    <TextField label="Name" value="" onChange={() => {}} error="Required" />
  </TamaguiProvider>,
);
