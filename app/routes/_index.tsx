
import type { ActionFunction, LoaderFunctionArgs } from '@remix-run/cloudflare'
import { json, redirect } from '@remix-run/cloudflare'
import { Form, useLoaderData, useNavigate } from '@remix-run/react'
import { nanoid } from 'nanoid'
import invariant from 'tiny-invariant'
import { Button, ButtonLink } from '~/components/Button'
import { Disclaimer } from '~/components/Disclaimer'
import { Input } from '~/components/Input'
import { Label } from '~/components/Label'
import { useUserMetadata } from '~/hooks/useUserMetadata'
import { ACCESS_AUTHENTICATED_USER_EMAIL_HEADER } from '~/utils/constants'
import getUsername from '~/utils/getUsername.server'

export const loader = async ({ request, context }: LoaderFunctionArgs) => {
  const directoryUrl = context.USER_DIRECTORY_URL
  const username = await getUsername(request)
  invariant(username)
  const usedAccess = request.headers.has(ACCESS_AUTHENTICATED_USER_EMAIL_HEADER)
  return json({ username, usedAccess, directoryUrl })
}

export const action: ActionFunction = async ({ request }) => {
  const room = (await request.formData()).get('room')
  invariant(typeof room === 'string')
  return redirect(room.replace(/ /g, '-'))
}

export default function Index() {
  const { username, usedAccess } = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const { data } = useUserMetadata(username)

  return (
    <main className="relative flex min-h-full flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#0b1020] dark:text-white">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between border-b border-slate-200/70 px-6 py-5 dark:border-white/10 sm:px-10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-600/20">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
              <rect x="3" y="6" width="13" height="12" rx="3" />
              <path d="m16 10 5-3v10l-5-3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight">LinkUp</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium">
              {data?.displayName || 'Welcome'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your personal meeting space
            </p>
          </div>
          {!usedAccess && (
            <a
              href="/set-username"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium transition hover:bg-slate-100 dark:border-white/10 dark:hover:bg-white/5"
            >
              Edit profile
            </a>
          )}
        </div>
      </header>

      {/* Main content */}
      <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-16 sm:px-10">

        <div className="grid items-center gap-12 lg:grid-cols-2">

          {/* Introduction */}
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 dark:border-violet-400/20 dark:bg-violet-400/10 dark:text-violet-300">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Your space to connect
            </div>

            <h1 className="max-w-xl text-5xl font-bold leading-tight tracking-tight sm:text-6xl">
              Video calls,
              <span className="block text-violet-600 dark:text-violet-400">
                made simple.
              </span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-slate-600 dark:text-slate-400">
              Connect face to face, share your screen and chat.
              Everything you need for a good conversation, all in one place.
            </p>

            <div className="mt-8 flex flex-wrap gap-5 text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-2">
                <span className="text-violet-500">✓</span> Video meetings
              </span>
              <span className="flex items-center gap-2">
                <span className="text-violet-500">✓</span> Screen sharing
              </span>
              <span className="flex items-center gap-2">
                <span className="text-violet-500">✓</span> Live chat
              </span>
            </div>
          </div>

          {/* Meeting actions */}
          <div className="w-full max-w-md lg:ml-auto">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/40 dark:border-white/10 dark:bg-[#151c2e] dark:shadow-black/20 sm:p-8">

              <h2 className="text-xl font-semibold">Ready to meet?</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Start a new conversation or join an existing room.
              </p>

              <div className="mt-7">
                <ButtonLink
                  to="/new"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-700"
                  onClick={(e) => {
                    e.preventDefault()
                    navigate(`/${nanoid(8)}`)
                  }}
                >
                  <span className="text-lg">＋</span>
                  Create a new meeting
                </ButtonLink>
              </div>

              <div className="my-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Or join a meeting
                </span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
              </div>

              <Form method="post" className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="room">Meeting name or code</Label>
                  <Input
                    name="room"
                    id="room"
                    required
                    placeholder="Enter a meeting name"
                  />
                </div>

                <Button
                  type="submit"
                  displayType="secondary"
                  className="w-full justify-center rounded-xl py-3 text-sm font-semibold"
                >
                  Join meeting →
                </Button>
              </Form>

              <p className="mt-5 text-center text-xs text-slate-400">
                Share your meeting link to invite others.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-200/70 px-6 py-5 dark:border-white/10 sm:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
          <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            LinkUp
            <span className="ml-2 font-normal">· Meet. Talk. Share.</span>
          </span>
          <div className="text-xs text-slate-400">
            <Disclaimer />
          </div>
        </div>
      </footer>

    </main>
  )
}
