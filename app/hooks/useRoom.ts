
import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import type { ClientMessage, RoomState, ServerMessage } from '~/types/Messages'

import usePartySocket from 'partysocket/react'
import type { UserMedia } from './useUserMedia'

export type ChatMessage = {
	id: string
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

	const userLeft = useCallback(() => {
		userLeftFunctionRef.current()
	}, [])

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
					setRoomState((previous) =>
						JSON.stringify(message.state) === JSON.stringify(previous)
							? previous
							: message.state
					)
					break

				case 'directMessage':
					setChatMessages((previous) => [
						...previous,
						{
							id: crypto.randomUUID(),
							from: message.from,
							message: message.message,
							timestamp: Date.now(),
						},
					])
					break

				case 'error':
					console.error('Room error:', message.error)
					break

				case 'muteMic':
					userMedia.turnMicOff()
					break

				case 'partyserver-pong':
				case 'e2eeMlsMessage':
				case 'userLeftNotification':
					break

				default:
					message satisfies never
			}
		},
	})

	userLeftFunctionRef.current = () =>
		websocket.send(JSON.stringify({ type: 'userLeft' } satisfies ClientMessage))

	const sendChatMessage = useCallback(
		(message: string) => {
			const trimmed = message.trim()
			if (!trimmed) return

			const recipients = roomState.users.filter(
				(user) => user.id !== websocket.id && user.joined
			)

			setChatMessages((previous) => [
				...previous,
				{
					id: crypto.randomUUID(),
					from: 'You',
					message: trimmed,
					timestamp: Date.now(),
				},
			])

			recipients.forEach((user) => {
				websocket.send(
					JSON.stringify({
						type: 'directMessage',
						to: user.id,
						message: trimmed,
					} satisfies ClientMessage)
				)
			})
		},
		[roomState.users, websocket]
	)

	useEffect(() => {
		function onBeforeUnload() {
			userLeftFunctionRef.current()
		}

		window.addEventListener('beforeunload', onBeforeUnload)
		return () => window.removeEventListener('beforeunload', onBeforeUnload)
	}, [websocket])

	useEffect(() => {
		const interval = setInterval(() => {
			if (websocket.readyState === WebSocket.OPEN) {
				websocket.send(
					JSON.stringify({ type: 'heartbeat' } satisfies ClientMessage)
				)
			}
		}, 5000)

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

	return {
		identity,
		otherUsers,
		websocket,
		roomState,
		chatMessages,
		sendChatMessage,
	}
}
