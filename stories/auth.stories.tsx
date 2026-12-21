import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Languages } from "lucide-react";
import { AuthLayout, Button, Field, Input, ProductLockup } from "@fabrials/ui";

const meta = {
  title: "Patterns/Sign in",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Form({ children }: { children?: ReactNode }) {
  return (
    <form className="catalogue-stack" onSubmit={(event) => event.preventDefault()}>
      <Field label="Email address">{(props) => <Input {...props} type="email" autoComplete="username" placeholder="you@example.com" />}</Field>
      <Button type="submit" size="lg">
        Send sign-in link
      </Button>
      {children}
    </form>
  );
}

const corner = (
  <Button variant="ghost" size="lg">
    <Languages aria-hidden />
    English
  </Button>
);

const brand = <ProductLockup product="Open Email" tagline="by Fabrials" size="lg" />;

/** With an aside the card anchors to the inline start of its column, next to optional help. The corner control follows the card in the DOM. */
function Aside({ align }: { align?: "start" | "center" }) {
  return (
    <AuthLayout
      brand={brand}
      title="Sign in to your mailbox"
      description="We’ll send a link to your recovery address."
      footer="The link expires in 15 minutes."
      aside={<p style={{ padding: "var(--fui-page-padding)" }}>Lost access to your recovery address? Ask your mailbox administrator to update it.</p>}
      actions={corner}
      align={align}
    >
      <Form />
    </AuthLayout>
  );
}

function Plain({ align }: { align?: "start" | "center" }) {
  return (
    <AuthLayout
      brand={brand}
      title="Sign in to your mailbox"
      description="We’ll send a link to your recovery address."
      footer="The link expires in 15 minutes."
      actions={corner}
      align={align}
    >
      <Form />
    </AuthLayout>
  );
}

export const AsideAuto: Story = { name: "Beside help", render: () => <Aside /> };
export const AsideCentred: Story = { name: "Beside help, centred", render: () => <Aside align="center" /> };
export const Centred: Story = { name: "No aside", render: () => <Plain /> };
export const Start: Story = { name: "Anchored to the start", render: () => <Plain align="start" /> };
