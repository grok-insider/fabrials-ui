"use client";

import {
  Button,
  Dialog,
  DialogContent,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Field,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  Switch,
  useIsMobile,
} from "@fabrials/ui";
import type { ExampleSet } from "./types";

const stack = { display: "grid", gap: "var(--fui-space-4)" } as const;
const folders = ["Inbox", "Starred", "Receipts", "Travel", "House", "School", "Harbour", "Suppliers", "Insurance", "Taxes", "Recipes", "Newsletters", "Garden", "Concerts", "Library", "Permits", "Old accounts", "Archive"];

/** One task with two frames: a drawer under a thumb, a dialog where there is room. */
function RenameTask() {
  const phone = useIsMobile();
  const Frame = phone ? Drawer : Dialog;
  const Content = phone ? DrawerContent : DialogContent;
  return (
    <Frame>
      <DrawerTrigger render={<Button variant="outline" />}>Rename account</DrawerTrigger>
      <Content>
        <DrawerHeader>
          <DrawerTitle>Rename account</DrawerTitle>
          <DrawerDescription>The new name shows in the account list and in reports.</DrawerDescription>
        </DrawerHeader>
        <Field label="Account alias">{(props) => <Input {...props} defaultValue="Engineering" />}</Field>
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
          <DrawerClose render={<Button />}>Save name</DrawerClose>
        </DrawerFooter>
      </Content>
    </Frame>
  );
}

export const drawerExamples: ExampleSet = {
  examples: [
    {
      id: "filters",
      title: "A few settings, under the thumb",
      description:
        "`DrawerContent` is as tall as what it holds. A finger pulls it down from any part of it, and it goes with the finger until it is let go; the X, Escape and a press on the veil close it too. It takes the focus itself, so the phone does not open its keyboard over it.",
      code: `<Drawer>
  <DrawerTrigger render={<Button variant="outline" />}>Filter messages</DrawerTrigger>
  <DrawerContent>
    <DrawerHeader>
      <DrawerTitle>Filter messages</DrawerTitle>
      <DrawerDescription>Only the ones that match stay in the list.</DrawerDescription>
    </DrawerHeader>
    <Field label="Sender">{(props) => <Input {...props} />}</Field>
    <DrawerFooter>
      <DrawerClose render={<Button variant="outline" />}>Clear</DrawerClose>
      <DrawerClose render={<Button />}>Show messages</DrawerClose>
    </DrawerFooter>
  </DrawerContent>
</Drawer>`,
      render: () => (
        <Drawer>
          <DrawerTrigger render={<Button variant="outline" />}>Filter messages</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Filter messages</DrawerTitle>
              <DrawerDescription>Only the ones that match stay in the list.</DrawerDescription>
            </DrawerHeader>
            <div style={stack}>
              <Field label="Sender">{(props) => <Input {...props} />}</Field>
              {["Only unread", "With attachments"].map((label) => (
                <Label key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  {label} <Switch />
                </Label>
              ))}
            </div>
            <DrawerFooter>
              <DrawerClose render={<Button variant="outline" />}>Clear</DrawerClose>
              <DrawerClose render={<Button />}>Show messages</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ),
    },
    {
      id: "list",
      title: "A list longer than the window",
      description:
        "Between a `DrawerHeader` and a `DrawerFooter`, a `DrawerBody` is what scrolls, and a strip of the page is always left over the drawer. The list scrolls first: a finger pulls the drawer down only when the list is at its top.",
      code: `<Drawer>
  <DrawerTrigger render={<Button variant="outline" />}>Move message</DrawerTrigger>
  <DrawerContent>
    <DrawerHeader>
      <DrawerTitle>Move to a folder</DrawerTitle>
    </DrawerHeader>
    <DrawerBody>
      <RadioGroup defaultValue="Receipts" aria-label="Folder">…</RadioGroup>
    </DrawerBody>
    <DrawerFooter>
      <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
      <DrawerClose render={<Button />}>Move message</DrawerClose>
    </DrawerFooter>
  </DrawerContent>
</Drawer>`,
      render: () => (
        <Drawer>
          <DrawerTrigger render={<Button variant="outline" />}>Move message</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Move to a folder</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <RadioGroup aria-label="Folder" defaultValue="Receipts">
                {folders.map((folder) => (
                  <Label className="fui-choice" key={folder}>
                    <RadioGroupItem value={folder} /> {folder}
                  </Label>
                ))}
              </RadioGroup>
            </DrawerBody>
            <DrawerFooter>
              <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
              <DrawerClose render={<Button />}>Move message</DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ),
    },
    {
      id: "dialog",
      title: "A drawer on a phone, a dialog where there is room",
      description:
        "Every part but `Drawer` and `DrawerContent` is the dialog's own under another name, so one body serves both frames. `useIsMobile` picks the frame from the width of the window.",
      code: `const phone = useIsMobile();
const Frame = phone ? Drawer : Dialog;
const Content = phone ? DrawerContent : DialogContent;

<Frame>
  <DrawerTrigger render={<Button variant="outline" />}>Rename account</DrawerTrigger>
  <Content>
    <DrawerHeader>
      <DrawerTitle>Rename account</DrawerTitle>
      <DrawerDescription>
        The new name shows in the account list and in reports.
      </DrawerDescription>
    </DrawerHeader>
    <Field label="Account alias">{(props) => <Input {...props} />}</Field>
    <DrawerFooter>
      <DrawerClose render={<Button variant="outline" />}>Cancel</DrawerClose>
      <DrawerClose render={<Button />}>Save name</DrawerClose>
    </DrawerFooter>
  </Content>
</Frame>`,
      render: () => <RenameTask />,
    },
  ],
};
