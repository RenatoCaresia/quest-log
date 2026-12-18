"use client";

import { DesenhoDoAvatar } from "@/components/DesenhoDoAvatar";
import type { Avatar } from "@/domain/conta/avatar";
import { useAvatarDeAgora } from "@/lib/conta/previa-do-avatar";

type Props = { avatar: Avatar | null; inicial: string; grande?: boolean };

/** Quem entrou, num círculo: o desenho escolhido ou a inicial (QL-12). É só visual. */
export function AvatarDaConta({ avatar, inicial, grande = false }: Props) {
  const deAgora = useAvatarDeAgora(avatar);
  return (
    <span aria-hidden="true" className="avatar-da-conta" data-grande={grande || undefined} data-avatar={deAgora ?? "inicial"}>
      {deAgora ? <DesenhoDoAvatar avatar={deAgora} tamanho={grande ? 32 : 24} /> : inicial}
    </span>
  );
}
