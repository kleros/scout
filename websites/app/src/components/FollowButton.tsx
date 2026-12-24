import React from 'react'
import styled from 'styled-components'
import { useAccount } from 'wagmi'
import { StyledButton } from 'components/Button'
import NotificationsIcon from 'svgs/menu-icons/notifications.svg'
import {
  offeredChannels,
  useFollow,
  useNotifyConfig,
  useNotifyProfile,
  useNotifySignIn,
} from 'hooks/useNotifications'
import { errorToast, successToast } from 'utils/wrapWithToast'

const Button = styled(StyledButton)<{ $active: boolean }>`
  color: ${({ $active }) => ($active ? 'var(--accent)' : 'var(--text)')};

  svg {
    width: 14px;
    height: 14px;
    fill: currentColor;
  }
`

/**
 * Follow an item to get notified about its challenges, evidence, rulings and
 * appeals. Parties of an item are notified without following it.
 */
const FollowButton: React.FC<{ itemId: string }> = ({ itemId }) => {
  const { address } = useAccount()
  const config = useNotifyConfig()
  const profile = useNotifyProfile()
  const signIn = useNotifySignIn()
  const signedIn = Boolean(profile.data?.signedIn)
  const { following, toggle } = useFollow(
    itemId,
    signedIn ? profile.data?.address : undefined,
  )

  if (!config.isSuccess || !address) return null

  const busy = signIn.isPending || toggle.isPending
  // Promise only what this deployment can send.
  const channels = offeredChannels(config.data.channels)
  const onClick = async () => {
    try {
      if (!signedIn) await signIn.mutateAsync()
      await toggle.mutateAsync()
      successToast(
        following
          ? 'Unfollowed.'
          : channels
            ? `Following. Set up ${channels} in Settings → Notifications.`
            : "Following. Its activity will show in Scout's bell.",
      )
    } catch (error) {
      errorToast(
        error instanceof Error ? error.message : 'Could not update follow.',
      )
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="small"
      $active={following}
      disabled={busy}
      onClick={onClick}
      title="Get notified about challenges, evidence, rulings and appeals on this entry"
      aria-pressed={following}
    >
      <NotificationsIcon aria-hidden />
      {busy ? 'Saving…' : following ? 'Following' : 'Follow'}
    </Button>
  )
}

export default FollowButton
