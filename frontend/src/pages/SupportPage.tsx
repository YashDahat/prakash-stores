import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useCreateSupportCase, useMyCases } from '@/hooks/supportHooks';
import { SupportStatus } from '@/types/support';

const formSchema = z.object({
  subject: z.string().min(1, 'Subject is required'),
  message: z.string().min(1, 'Please describe your issue'),
});

const statusClass = (s: SupportStatus): string =>
  s === SupportStatus.RESOLVED || s === SupportStatus.CLOSED ? 'bg-green-500'
    : s === SupportStatus.IN_PROGRESS ? 'bg-blue-500'
      : 'bg-yellow-500';

export default function SupportPage(): React.JSX.Element {
  const { data: cases, isLoading } = useMyCases();
  const { mutateAsync, isPending } = useCreateSupportCase();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { subject: '', message: '' },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>): Promise<void> => {
    try {
      await mutateAsync(values);
      toast.success('Support request submitted! We will get back to you.');
      form.reset();
    } catch (error) {
      toast.error(`Failed to submit: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return (
    <section className="py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-[#212121] mb-2">Support</h1>
          <p className="text-gray-600">Have a question or an issue with an order? Send us a message and track its status here.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Raise a support request</CardTitle></CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Wrong size delivered" {...field} data-testid="support-subject" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Message</FormLabel>
                      <FormControl>
                        <Textarea rows={5} placeholder="Describe your issue…" {...field} data-testid="support-message" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-[#E87A00] hover:bg-[#D46C00] text-white font-semibold rounded-full px-8 py-3"
                  data-testid="support-submit"
                >
                  {isPending ? 'Submitting…' : 'Submit request'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div>
          <h2 className="text-2xl font-semibold mb-4">Your requests</h2>
          {isLoading ? (
            <p className="text-gray-500">Loading…</p>
          ) : cases && cases.length > 0 ? (
            <div className="space-y-4" data-testid="support-my-cases">
              {cases.map((c) => (
                <Card key={c.id}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-lg">{c.subject}</CardTitle>
                    <Badge className={statusClass(c.status)}>{c.status.replace(/_/g, ' ')}</Badge>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{c.message}</p>
                    {c.response && (
                      <div className="rounded-md border-l-4 border-[#E87A00] bg-orange-50 p-3">
                        <p className="text-sm font-semibold text-[#1A3A6D]">Our reply</p>
                        <p className="text-sm text-gray-800 whitespace-pre-wrap">{c.response}</p>
                      </div>
                    )}
                    <p className="text-xs text-gray-400">Raised {new Date(c.createdAt).toLocaleString('en-IN')}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-gray-500" data-testid="support-no-cases">You haven't raised any requests yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}
