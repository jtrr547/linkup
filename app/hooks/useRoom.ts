
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ClientMessage, RoomState, ServerMessage } from '~/types/Messages'

import usePartySocket from 'partysocket/react'
import type { UserMedia } from './useUserMedia'

export type ChatMessage = {
	from: string
	message: string
	timestamp: number
}

export default function useRoom({
	roomName,
	userMedia,
}: {
	roomName: string
	userMedia: UserMedia
}) {
	const [roomState, setRoomState] = useState<RoomState>({
		users: [],
		ai: { enabled: false },
	})

	const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])

	const userLeftFunctionRef = useRef(() => {})

	useEffect(() => {
		return () => userLeftFunctionRef.current()
	}, [])

	const websocket = usePartySocket({
		party: 'rooms',
		room: roomName,
		onMessage: (e) => {
			const message = JSON.parse(e.data) as ServerMessage

			switch (message.type) {
				case 'roomState':
					// prevent updating state if nothing has changed
					setRoomState((previous) => {
						if (
							JSON.stringify(message.state) === JSON.stringify(previous)
						) {
							return previous
						}
						return message.state
					})
					break

				case 'error':
					console.error('Received error message from WebSocket')
					console.error(message.error)
					break

				case 'directMessage':
					break

				case 'roomChatMessage':
					setChatMessages((previous) => [
						...previous,
						{
							from: message.from,
							message: message.message,
							timestamp: message.timestamp,
						},
					])
					break

				case 'muteMic':
					userMedia.turnMicOff()
					break

				case 'partyserver-pong':
				case 'e2eeMlsMessage':
				case 'userLeftNotification':
					// do nothing
					break

				default:
					message satisfies never
					break
			}
		},
	})

	userLeftFunctionRef.current = () =>
		websocket.send(JSON.stringify({ type: 'userLeft' } satisfies ClientMessage))

	useEffect(() => {
		function onBeforeUnload() {
			userLeftFunctionRef.current()
		}

		window.addEventListener('beforeunload', onBeforeUnload)

		return () => {
			window.removeEventListener('beforeunload', onBeforeUnload)
		}
	}, [websocket])

	// setup a heartbeat
	useEffect(() => {
		const interval = setInterval(() => {
			websocket.send(
				JSON.stringify({ type: 'heartbeat' } satisfies ClientMessage)
			)
		}, 5_000)

		return () => clearInterval(interval)
	}, [websocket])

	const identity = useMemo(
		() => roomState.users.find((u) => u.id === websocket.id),
		[roomState.users, websocket.id]
	)

	const otherUsers = useMemo(
		() => roomState.users.filter((u) => u.id !== websocket.id && u.joined),
		[roomState.users, websocket.id]
	)

	const sendChatMessage = (message: string) => {
		const trimmed = message.trim()

		if (!trimmed || trimmed.length > 2000) return

		websocket.send(
			JSON.stringify({
				type: 'roomChatMessage',
				message: trimmed,
			} satisfies ClientMessage)
		)
	}

	return {
		identity,
		otherUsers,
		websocket,
		roomState,
		chatMessages,
		sendChatMessage,
	}
}
