// Example: Using shadcn Button Component
// This demonstrates how to use the new shadcn/ui components in your extension

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Send, Trash2, Settings } from 'lucide-react';

export function ShadcnExampleComponent() {
  const [method, setMethod] = React.useState('GET');
  const [url, setUrl] = React.useState('');
  const [showDialog, setShowDialog] = React.useState(false);

  const handleSend = () => {
    console.log('Sending request:', { method, url });
  };

  return (
    <div className="space-y-6 p-6">
      <h2 className="text-2xl font-bold">shadcn/ui Example</h2>

      {/* Button Examples */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Buttons</h3>
        <div className="flex gap-2 flex-wrap">
          <Button onClick={handleSend}>
            <Send className="mr-2 h-4 w-4" />
            Send Request
          </Button>
          <Button variant="secondary">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </Button>
          <Button variant="destructive" onClick={() => setShowDialog(true)}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
          <Button variant="outline">Cancel</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="link">Link</Button>
        </div>
      </div>

      {/* Button Sizes */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Button Sizes</h3>
        <div className="flex gap-2 items-center">
          <Button size="sm">Small</Button>
          <Button size="default">Default</Button>
          <Button size="lg">Large</Button>
          <Button size="icon">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Input Example */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Input</h3>
        <div className="space-y-2 max-w-md">
          <Label htmlFor="url">Request URL</Label>
          <Input
            id="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://api.example.com/endpoint"
          />
        </div>
      </div>

      {/* Select Example */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Select</h3>
        <div className="max-w-md">
          <Select value={method} onValueChange={setMethod}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="GET">GET</SelectItem>
              <SelectItem value="POST">POST</SelectItem>
              <SelectItem value="PUT">PUT</SelectItem>
              <SelectItem value="PATCH">PATCH</SelectItem>
              <SelectItem value="DELETE">DELETE</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Alert Dialog Example */}
      <AlertDialog open={showDialog} onOpenChange={setShowDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your
              request and remove it from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => console.log('Deleted')}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
