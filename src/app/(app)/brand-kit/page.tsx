import type { Metadata } from "next";
import { CameraIcon, PencilIcon, PlusIcon, PrinterIcon, Trash2Icon, UtensilsIcon } from "lucide-react";

import { PhotoPieces, RecipePieces } from "@/app/(app)/brand-kit/recipe-pieces";
import { Breadcrumb } from "@/components/breadcrumb";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox, CheckboxRow } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Empty, Progress, Working } from "@/components/ui/status";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

export const metadata: Metadata = { title: "Brand kit" };

const COLORS = [
  ["Primary", "bg-primary"],
  ["Accent", "bg-butter"],
  ["Text", "bg-foreground"],
  ["Soft text", "bg-muted-foreground"],
  ["Placeholder", "bg-placeholder"],
  ["Warning", "bg-warning"],
  ["Muted", "bg-muted"],
  ["Border", "bg-border"],
  ["Outline", "bg-input"],
  ["Error", "bg-destructive"],
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t pt-5">
      <h2 className="mb-4 text-sm font-medium text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

export default function BrandKitPage() {
  return (
    <div className="flex flex-col gap-9">
      <h1 className="text-2xl font-semibold tracking-[-0.015em]">Brand kit</h1>

      <Section title="Color">
        <ul className="grid grid-cols-2 gap-5 sm:grid-cols-5">
          {COLORS.map(([name, fill]) => (
            <li key={name} className="font-medium">
              <div className={`mb-2 h-16 rounded-xl border ${fill}`} />
              {name}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Text">
        <p className="font-display text-4xl">Espresso Brownies</p>
        <p className="mt-4 text-2xl font-semibold tracking-[-0.015em]">Review recipe</p>
        <p className="mt-4 font-display text-lg">Tortilla Soup</p>
        <p className="mt-4 text-lg font-semibold">Ingredients</p>
        <p className="mt-4 text-lg">Mix in the eggs.</p>
        <p className="mt-4">Save recipe</p>
        <p className="mt-4 text-sm text-muted-foreground">Added by Mom, Nov 17</p>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Save recipe</Button>
          <Button variant="outline">
            <PencilIcon aria-hidden />
            Edit
          </Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="butter">
            <UtensilsIcon aria-hidden />I made this
          </Button>
          <Button variant="outline" size="icon" aria-label="Print">
            <PrinterIcon aria-hidden />
          </Button>
          <Button disabled>Saving</Button>
        </div>
        <Tabs defaultValue="recipe" className="mt-5">
          <TabsList aria-label="View">
            <TabsTrigger value="recipe">Recipe</TabsTrigger>
            <TabsTrigger value="grid">Grid</TabsTrigger>
          </TabsList>
          <TabsContent value="recipe" className="mt-3">The recipe shows here.</TabsContent>
          <TabsContent value="grid" className="mt-3">The grid shows here.</TabsContent>
        </Tabs>
      </Section>

      <Section title="Fields">
        <div className="grid gap-8 md:grid-cols-2">
          <Field label="Title">
            <Input defaultValue="Espresso Brownies" />
          </Field>
          <Field label="Category">
            <NativeSelect defaultValue="Dessert">
              <option>Dessert</option>
              <option>Dinner</option>
            </NativeSelect>
          </Field>
          <Field label="Side notes">
            <Textarea placeholder="Stories and tips from the card" />
          </Field>
          <Field label="Phone number" error="This number isn’t on the family list.">
            <Input type="tel" defaultValue="(555) 010-0177" />
          </Field>
          <div>
            <CheckboxRow defaultChecked count={17}>Grandma Brewer</CheckboxRow>
            <CheckboxRow count={12}>Mom</CheckboxRow>
          </div>
          <div className="flex items-center gap-4">
            <Switch aria-label="Example, off" />
            <Switch aria-label="Example, on" defaultChecked />
            <Checkbox aria-label="Example" defaultChecked />
          </div>
        </div>
      </Section>

      <Section title="Recipe form">
        <Breadcrumb here="New recipe" />
        <RecipePieces />
      </Section>

      <Section title="Photos">
        <PhotoPieces />
      </Section>

      <Section title="Alerts">
        <div className="grid gap-5 md:grid-cols-2">
          <Alert title="Read from 2 photos">Look it over before saving.</Alert>
          <Alert kind="success" title="Recipe saved">Espresso Brownies is in the library for everyone to see.</Alert>
          <Alert kind="warning" title="3 things to check">Some amounts were hard to read on the card.</Alert>
          <Alert kind="error" title="We couldn’t save this recipe">
            <p>Your changes are still here. Check your connection and try again.</p>
            <Button variant="outline" className="mt-3">Try again</Button>
          </Alert>
        </div>
      </Section>

      <Section title="Dialogs and menus">
        <div className="flex flex-wrap items-center gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open the delete dialog</Button>
            </DialogTrigger>
            <DialogContent title="Delete this post?" description="The photos, caption and comments will be gone for good.">
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Keep it</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="destructive">Delete post</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost">Options</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>
                <PencilIcon aria-hidden />
                Edit post
              </DropdownMenuItem>
              <DropdownMenuItem destructive>
                <Trash2Icon aria-hidden />
                Delete post
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Avatar>TB</Avatar>
        </div>
      </Section>

      <Section title="Waiting and empty pages">
        <div className="grid gap-8 md:grid-cols-2">
          <Working>Reading 2 photos</Working>
          <Progress label="Uploading photo 2 of 2" percent={60} />
          <Empty
            icon={CameraIcon}
            title="Nothing shared yet"
            description="Post a photo of something you cooked, and the whole family will see it here."
          >
            <Button>
              <PlusIcon aria-hidden />
              Share a meal
            </Button>
          </Empty>
        </div>
      </Section>
    </div>
  );
}
