"use client";

import { CommandItem } from "@nocoo/basalt/components/command-palette";
import { ListTodo } from "@nocoo/basalt/icons";
import { TodoDueChip } from "@/components/dashboard/todo-due-chip";
import { TodoTagChip } from "@/components/dashboard/todo-tag-chip";
import type { TodoTreeNode } from "@/lib/db/scoped";
import { highlightMatches } from "@/models/links";
import { HighlightText } from "./highlight-text";

interface TodoResultItemProps {
  todo: TodoTreeNode;
  trimmedQuery: string;
  /** Reference "now" for the due chip; injected for testability. */
  now?: Date;
  onNavigate: (todoId: number) => void;
}

export function TodoResultItem({ todo, trimmedQuery, now, onNavigate }: TodoResultItemProps) {
  const displayTitle = todo.title.length > 0 ? todo.title : "Untitled";

  return (
    <CommandItem
      key={`todo-${todo.id}`}
      value={`todo-${todo.id}`}
      className="flex items-start gap-3 py-2"
      onSelect={() => onNavigate(todo.id)}
    >
      <div className="mt-1 shrink-0">
        <div className="flex h-3.5 w-3.5 items-center justify-center rounded-basalt-xs bg-basalt-accent">
          <ListTodo className="w-2 h-2 text-basalt-muted-foreground/60" strokeWidth={2} />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={
            "truncate text-sm font-medium leading-tight" +
            (todo.done ? " line-through text-basalt-muted-foreground/70" : "")
          }
        >
          <HighlightText segments={highlightMatches(displayTitle, trimmedQuery)} />
        </p>
        {todo.excerpt ? (
          <p className="mt-1 truncate text-xs leading-tight text-basalt-muted-foreground/70">
            <HighlightText segments={highlightMatches(todo.excerpt, trimmedQuery)} />
          </p>
        ) : null}
        {(todo.tagNames.length > 0 || todo.dueAt !== null) && (
          <div className="mt-1 flex flex-wrap items-center gap-2 text-basalt-xs leading-none text-basalt-muted-foreground">
            {todo.tagNames.slice(0, 3).map((name) => (
              <TodoTagChip key={name} name={name} />
            ))}
            {todo.tagNames.length > 3 ? (
              <span className="text-basalt-xs text-basalt-muted-foreground/70">
                +{todo.tagNames.length - 3}
              </span>
            ) : null}
            <TodoDueChip dueAt={todo.dueAt} done={todo.done} {...(now ? { now } : {})} />
          </div>
        )}
      </div>
    </CommandItem>
  );
}
