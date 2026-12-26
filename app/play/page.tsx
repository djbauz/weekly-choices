"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useRouter } from "next/navigation"

type League = {
  league_id: string
  league_name: string
  league_start: string | null
  league_end: string | null
  league_end_recent: boolean
  user_status: string | null
  nickname: string
  league_status: string
  rounds_count: number
  total_players: number
  active_players: number
  eliminated_players: number
  is_league_admin: boolean
}


export default function PlayPage() {

  const [leagues, setLeagues] = useState<League[] | null>(null)
  const [invitations, setInvitations] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [acceptingInvitation, setAcceptingInvitation] = useState<string | null>(null)

  const router = useRouter()
  const [expandedLeague, setExpandedLeague] = useState<string | null>(null)


  useEffect(() => {
    loadData()
  }, [])


  async function openMatrix(leagueId: string) {
    router.push(`/matrix/${leagueId}`)
  }


  async function openDashboard(leagueId: string) {
    router.push(`/dashboard/${leagueId}`)
  }

  async function openWinners(leagueId: string) {
    router.push(`/winners/${leagueId}`)
  }

  function formatDate(dateString: string) {
    if (!dateString) return "—";

    return new Date(dateString).toLocaleDateString("it-IT", {
      timeZone: "Europe/Rome",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  async function loadData() {

    setLoading(true)

    const {
      data: { session }
    } = await supabase.auth.getSession()

    if (!session?.user) {
      location.href = "/"
      return
    }


    // Load leagues
    const {
      data: leaguesData,
      error: leaguesError
    } = await supabase
      .rpc("get_my_leagues_dashboard_v2")


    if (leaguesError) {
      console.error(leaguesError)
      setLeagues([])
    } else {
      setLeagues(leaguesData || [])
    }


    // Load pending invitations
    const {
      data: invitationsData,
      error: invitationError
    } = await supabase
      .rpc("get_my_pending_invitations")


    if (invitationError) {
      console.error(invitationError)
      setInvitations([])
    } else {
      setInvitations(invitationsData || [])
    }


    setLoading(false)
  }


  async function acceptInvitation(invitationId: string) {

    setAcceptingInvitation(invitationId)

    const {
      data,
      error
    } = await supabase
      .rpc("accept_league_invitation", {
        p_invitation_id: invitationId
      })


    if (error) {
      console.error(error)
      alert(error.message)
      setAcceptingInvitation(null)
      return
    }


    console.log("Invitation accepted. League member:", data)

    setAcceptingInvitation(null)

    // Reload leagues + invitations
    await loadData()
  }


  if (loading || leagues === null || invitations === null) {

    return (
      <div className="container">
        <h1 className="text-2xl font-bold">
          Loading...
        </h1>
      </div>
    )

  }


  return (
    <div className="container">

      <h1 className="text-2xl font-bold">

        {leagues.length > 0
          ? `Ciao ${leagues[0]?.nickname}`
          : "Ciao New User"
        }

      </h1>

      <br />


      {/* PENDING INVITATIONS */}

      {invitations.length > 0 && (

        <div className="invitationContainer">

          {invitations.map((invitation) => (

            <div
              key={invitation.invitation_id}
              className="invitationCard"
            >

              <div>
                Hai un invito pendente alla lega{" "}
                <strong>
                  {invitation.league_name}
                </strong>
              </div>


              <button
                className="playBtn"
                onClick={() =>
                  acceptInvitation(invitation.invitation_id)
                }
                disabled={
                  acceptingInvitation === invitation.invitation_id
                }
              >

                {acceptingInvitation === invitation.invitation_id
                  ? "Accettando..."
                  : "Accetta invito"
                }

              </button>

            </div>

          ))}

        </div>

      )}


      {/* NO LEAGUES */}

      {leagues.length === 0 && (

        <h2 className="text-xl font-semibold">
          In attesa di entrare nella tua prima league
        </h2>

      )}


      {/* LEAGUES */}

      {leagues.length > 0 && (

        <>

          {leagues.map((league) => {

            const isFinished = league.league_status === "finished"
            const isRecentlyFinished = isFinished && league.league_end_recent

            return (

              <div
                key={league.league_id}

                className={
                  isRecentlyFinished
                    ? "leagueCard finished recent"
                    : isFinished
                      ? "leagueCard finished"
                      : "leagueCard"
                }

                onClick={() =>
                  setExpandedLeague(
                    expandedLeague === league.league_id
                      ? null
                      : league.league_id
                  )
                }
              >

                {/* ALWAYS VISIBLE */}

                <h2 className="text-xl font-semibold flex items-center gap-2">

                  {league.user_status === "winner" && (
                    <span className="text-yellow-500">
                      🏆
                    </span>
                  )}

                  {league.league_name}

                </h2>


                {/* ONLY WHEN EXPANDED */}

                {expandedLeague === league.league_id && (

                  <>

                    {league.league_status === "draft" && (
                      <div className="leagueStartDate">
                        Data d'inizio: {formatDate(league.league_start || "")}
                      </div>
                    )}

                    <div>
                      🚀 Round Totali: {league.rounds_count}
                    </div>

                    <div>
                      ⚽ Giocatori Totali: {league.total_players}
                    </div>

                    <div>
                      ✅ Giocatori Attivi: {league.active_players}
                    </div>

                    <div>
                      🚫 Giocatori Eliminati: {league.eliminated_players}
                    </div>

                    <div>
                      🏁 Status Giocatore: {league.user_status || "—"}
                    </div>


                    {/* PARTITE / WINNERS */}

                    {isFinished ? (

                      <button
                        className="playBtn"
                        onClick={(e) => {
                          e.stopPropagation()
                          openWinners(league.league_id)
                        }}
                      >
                        Winners
                      </button>

                    ) : (

                      <button
                        className="playBtn"
                        onClick={(e) => {
                          e.stopPropagation()
                          openDashboard(league.league_id)
                        }}
                        disabled={league.league_status === "draft"}
                        title={
                          league.league_status === "draft"
                            ? "Le partite non sono ancora disponibili"
                            : ""
                        }
                      >
                        Partite
                      </button>

                    )}


                    &nbsp;&nbsp;&nbsp;&nbsp;


                    {/* ROUNDS */}

                    <button
                      className="playBtn"
                      onClick={(e) => {
                        e.stopPropagation()
                        openMatrix(league.league_id)
                      }}
                    >
                      Rounds
                    </button>


                    &nbsp;&nbsp;&nbsp;&nbsp;


                    {/* ADMIN */}

                    {league.is_league_admin &&
                      league.league_status === "draft" && (

                        <button
                          className="playBtn"
                          onClick={(e) => {
                            e.stopPropagation()
                            router.push(`/league-admin/${league.league_id}`)
                          }}
                        >
                          Admin
                        </button>

                      )}

                  </>

                )}

              </div>

            )

          })}

        </>

      )}

    </div>
  )
}