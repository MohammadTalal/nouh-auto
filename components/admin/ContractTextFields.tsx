"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  CONTRACT_BLOCKS,
  DEFAULT_CONTRACT_TEXT,
  MAX_BLOCK_LENGTH,
  type ContractText,
} from "@/lib/sales/contract-text";

// the contract's fixed paragraphs, each with a way back to the default wording
export function ContractTextFields({ initial }: { initial: ContractText }) {
  const [text, setText] = useState(initial);

  return (
    <div className="flex flex-col gap-6">
      {([1, 2] as const).map((page) => (
        <fieldset key={page} className="flex flex-col gap-5">
          <legend className="mb-3 font-medium">
            Page {page} of the contract
          </legend>
          {CONTRACT_BLOCKS.filter((block) => block.page === page).map(
            ({ key, label, rows }) => {
              const changed = text[key].trim() !== DEFAULT_CONTRACT_TEXT[key];
              return (
                <div key={key} className="flex flex-col gap-1.5">
                  <Label htmlFor={`contract-${key}`}>{label}</Label>
                  <textarea
                    id={`contract-${key}`}
                    name={key}
                    rows={rows}
                    maxLength={MAX_BLOCK_LENGTH}
                    value={text[key]}
                    onChange={(event) =>
                      setText((current) => ({
                        ...current,
                        [key]: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-input bg-background p-3 text-sm"
                  />
                  {changed && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 self-start px-4"
                      aria-label={`Back to the default: ${label}`}
                      onClick={() =>
                        setText((current) => ({
                          ...current,
                          [key]: DEFAULT_CONTRACT_TEXT[key],
                        }))
                      }
                    >
                      Back to the default
                    </Button>
                  )}
                </div>
              );
            },
          )}
        </fieldset>
      ))}
    </div>
  );
}
