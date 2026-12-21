import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@fabrials/ui";
import "./highstorm.css";

const meta = {
  title: "Patterns/Highstorm",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

// Directory first: the collection is the page.
const products: [string, string, string][] = [
  ["Spanreed", "Shows what your AI coding subscriptions use and cost, from the terminal or the tray.", "Install Spanreed"],
  ["Syl", "Lets your agents drive and test desktop, browser and Android apps through a CLI and MCP.", "Read the Syl docs"],
  ["Usage AI", "Weekly numbers from Spanreed users who choose to share them.", "See this week"],
  ["ai.fabrials.com", "A hosted relay for Grok, Cursor Cloud Agents and Nous, with per-key limits.", "Open the relay"],
];

function Landing() {
  return (
    <div className="hs">
      <section className="hs-section" id="tools" aria-labelledby="hs-tools">
        <h1 id="hs-tools">Tools and services</h1>
        <ul className="hs-index">
          {products.map(([name, text, link]) => (
            <li key={name}>
              <h2>{name}</h2>
              <p>{text}</p>
              <a href="#tools">{link}</a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function SignIn() {
  return (
    <div className="hs-login">
      <form className="hs-login-card" onSubmit={(event) => event.preventDefault()}>
        <h1>Sign in to Fabrials</h1>
        <p>One account for fabrials.com, ai.fabrials.com and the admin console.</p>
        <Button type="submit">Continue with X</Button>
        <small>We read your X handle and avatar, nothing else.</small>
      </form>
    </div>
  );
}

export const Landing_: Story = { name: "Landing", render: () => <Landing /> };
export const SignIn_: Story = { name: "Sign in", render: () => <SignIn /> };
