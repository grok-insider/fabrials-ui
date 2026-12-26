import type { Meta, StoryObj } from "@storybook/react-vite";
import { AuthLayout, Button, PageHeader } from "@fabrials/ui";
import { Directory, FabrialsHeader } from "./site";
import "./pages.css";

const meta = {
  title: "Patterns/Highstorm",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const tools = [
  { name: "Spanreed", text: "Shows what your AI coding subscriptions use and cost, from the terminal or the tray.", link: "Install Spanreed", href: "#tools" },
  { name: "Syl", text: "Lets your agents drive and test desktop, browser and Android apps from the command line or through MCP.", link: "Read the Syl docs", href: "#tools" },
  { name: "Usage AI", text: "Numbers of the week from the Spanreed users who share them.", link: "See this week", href: "#tools" },
  { name: "ai.fabrials.com", text: "A hosted relay for Grok, Cursor Cloud Agents and Nous, with a limit for each key.", link: "Open the relay", href: "#tools" },
];

/** The collection is the page: whoever arrives came to find one of these. */
function Landing() {
  return (
    <div className="pg-site" id="top">
      <FabrialsHeader current="Products" />
      <main className="pg-section" id="tools">
        <PageHeader title="Tools and services" />
        <Directory entries={tools} headingLevel={2} />
      </main>
    </div>
  );
}

function SignIn() {
  return (
    <AuthLayout
      title="Sign in to Fabrials"
      description="One account for fabrials.com, ai.fabrials.com and the admin console."
      footer="X tells us your handle and your picture, nothing else."
    >
      <Button size="lg">Continue with X</Button>
    </AuthLayout>
  );
}

export const Landing_: Story = { name: "Landing", render: () => <Landing /> };
export const SignIn_: Story = { name: "Sign in", render: () => <SignIn /> };
