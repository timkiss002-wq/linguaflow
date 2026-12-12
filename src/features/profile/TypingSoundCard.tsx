import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TypingSoundPanel } from './TypingSoundPanel';

export function TypingSoundCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tiếng gõ phím</CardTitle>
        <CardDescription>Tiếng bàn phím cơ mỗi khi bạn gõ câu trả lời.</CardDescription>
      </CardHeader>
      <CardContent className="max-w-md">
        <TypingSoundPanel />
      </CardContent>
    </Card>
  );
}
