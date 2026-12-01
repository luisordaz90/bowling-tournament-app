// app/tournaments/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Trophy, Users, Calendar, BarChart3, ArrowLeft, Plus, Target, Settings, Eye, X, ChevronDown, ChevronUp } from 'lucide-react';
import ProtectedRoute from '../../components/ProtectedRoute';
import Breadcrumb from '../../components/Breadcrumb';
import { api, Tournament, Player } from '../../../lib/api';
import { formatDate } from '@/lib/dates';

export default function TournamentDetailPage() {
  const params = useParams();
  const tournamentId = params.id as string;
  
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [standings, setStandings] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'standings' | 'statistics' | 'rosters'>('overview');

  // Roster state
  const [registeredTeams, setRegisteredTeams] = useState<any[]>([]);
  const [teamRosters, setTeamRosters] = useState<Record<string, any[]>>({});
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const [addingPlayerTo, setAddingPlayerTo] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<string>('regular');
  const [rosterMessage, setRosterMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [rostersLoaded, setRostersLoaded] = useState(false);

  useEffect(() => {
    fetchTournamentData();
  }, [tournamentId]);

  const fetchTournamentData = async () => {
    try {
      setLoading(true);
      const [tournamentResponse, standingsResponse, statisticsResponse] = await Promise.all([
        api.tournaments.getById(tournamentId),
        api.statistics.getStandings(tournamentId),
        api.statistics.getTournamentStats(tournamentId),
      ]);
      
      setTournament(tournamentResponse);
      setStandings(standingsResponse);
      setStatistics(statisticsResponse);
      setError(null);
    } catch (err) {
      setError('Failed to fetch tournament data');
      console.error('Error fetching tournament data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRosterData = async () => {
    if (rostersLoaded) return;
    try {
      const [teams, players] = await Promise.all([
        api.registrations.getTeams(tournamentId),
        api.players.getAll(),
      ]);
      setRegisteredTeams(teams);
      setAllPlayers(players);

      const rosters: Record<string, any[]> = {};
      await Promise.all(
        teams.map(async (reg: any) => {
          try {
            const teamPlayers = await api.registrations.getPlayers(tournamentId, reg.teamId);
            rosters[reg.teamId] = teamPlayers;
          } catch {
            rosters[reg.teamId] = [];
          }
        })
      );
      setTeamRosters(rosters);
      setRostersLoaded(true);
    } catch (err) {
      console.error('Error loading roster data:', err);
    }
  };

  const handleAddPlayer = async (teamId: string) => {
    if (!selectedPlayerId) return;
    try {
      await api.registrations.registerPlayer({
        tournamentId,
        teamId,
        playerId: selectedPlayerId,
        role: selectedRole,
      });
      const updated = await api.registrations.getPlayers(tournamentId, teamId);
      setTeamRosters(prev => ({ ...prev, [teamId]: updated }));
      setAddingPlayerTo(null);
      setSelectedPlayerId('');
      setSelectedRole('regular');
      setRosterMessage({ type: 'success', text: 'Player added to roster.' });
    } catch (err: any) {
      setRosterMessage({ type: 'error', text: err.message || 'Failed to add player.' });
    }
  };

  const handleRemovePlayer = async (teamId: string, playerId: string) => {
    if (!confirm('Remove this player from the roster?')) return;
    try {
      await api.registrations.removePlayer(playerId, tournamentId, teamId);
      const updated = await api.registrations.getPlayers(tournamentId, teamId);
      setTeamRosters(prev => ({ ...prev, [teamId]: updated }));
      setRosterMessage({ type: 'success', text: 'Player removed from roster.' });
    } catch (err: any) {
      setRosterMessage({ type: 'error', text: err.message || 'Failed to remove player.' });
    }
  };

  const getAvailablePlayers = (teamId: string) => {
    const rostered = (teamRosters[teamId] || []).map((p: any) => p.playerId);
    return allPlayers.filter(p => !rostered.includes(p.id));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      </ProtectedRoute>
    );
  }

  if (error || !tournament) {
    return (
      <ProtectedRoute>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
            <p className="text-gray-600">{error || 'Tournament not found'}</p>
            <Link
              href="/tournaments"
              className="mt-4 inline-flex items-center text-blue-600 hover:text-blue-800"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Tournaments
            </Link>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Breadcrumb items={[
          { label: 'Tournaments', href: '/tournaments' },
          { label: tournament.name },
        ]} />
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/tournaments"
            className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Tournaments
          </Link>
          
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center">
                <Trophy className="h-8 w-8 text-blue-600 mr-3" />
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{tournament.name}</h1>
                  <p className="text-gray-600">{tournament.description}</p>
                </div>
              </div>
            </div>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                tournament.status
              )}`}
            >
              {tournament.status}
            </span>
          </div>
        </div>

        {/* Tournament Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <Calendar className="h-8 w-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Duration</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatDate(tournament.startDate)} - {formatDate(tournament.endDate)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-green-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Teams</p>
                <p className="text-lg font-semibold text-gray-900">
                  {statistics?.totalTeams || 0} / {tournament.maxTeams}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <BarChart3 className="h-8 w-8 text-purple-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Progress</p>
                <p className="text-lg font-semibold text-gray-900">
                  {tournament.sessionsCompleted} / {tournament.totalSessions}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <Trophy className="h-8 w-8 text-yellow-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Avg Score</p>
                <p className="text-lg font-semibold text-gray-900">
                  {statistics?.averageScore || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', name: 'Overview', icon: Trophy },
              { id: 'standings', name: 'Standings', icon: BarChart3 },
              { id: 'statistics', name: 'Statistics', icon: Users },
              { id: 'rosters', name: 'Rosters', icon: Users },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (tab.id === 'rosters') fetchRosterData();
                }}
                className={`flex items-center py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-4 w-4 mr-2" />
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Tournament Details</h3>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Session Type</dt>
                  <dd className="text-sm text-gray-900">{tournament.sessionType}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Total Sessions</dt>
                  <dd className="text-sm text-gray-900">{tournament.totalSessions}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Max Teams</dt>
                  <dd className="text-sm text-gray-900">{tournament.maxTeams}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Created</dt>
                  <dd className="text-sm text-gray-900">{new Date(tournament.createdAt).toLocaleDateString()}</dd>
                </div>
              </dl>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Team Management */}
                <Link
                  href={`/tournaments/${tournamentId}/edit`}
                  className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <Settings className="h-6 w-6 text-blue-600 mr-3" />
                  <div>
                    <p className="font-medium text-gray-900">Tournament Settings</p>
                    <p className="text-sm text-gray-500">Edit tournament details and teams</p>
                  </div>
                </Link>

                {/* Session Management */}
                <Link
                  href={`/tournaments/${tournamentId}/sessions`}
                  className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <Plus className="h-6 w-6 text-purple-600 mr-3" />
                  <div>
                    <p className="font-medium text-gray-900">Session Management</p>
                    <p className="text-sm text-gray-500">Create and manage sessions</p>
                  </div>
                </Link>

                {/* Match Management */}
                <Link
                  href="/matches"
                  className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <Calendar className="h-6 w-6 text-green-600 mr-3" />
                  <div>
                    <p className="font-medium text-gray-900">Match Management</p>
                    <p className="text-sm text-gray-500">Schedule and track matches</p>
                  </div>
                </Link>

                {/* Schedule Summary */}
                <Link
                  href={`/tournaments/${tournamentId}/schedule/summary`}
                  className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <Eye className="h-6 w-6 text-orange-600 mr-3" />
                  <div>
                    <p className="font-medium text-gray-900">Schedule Summary</p>
                    <p className="text-sm text-gray-500">View schedule overview and validation</p>
                  </div>
                </Link>

                {/* Detailed Statistics */}
                <Link
                  href={`/tournaments/${tournamentId}/detailed-statistics`}
                  className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <Target className="h-6 w-6 text-red-600 mr-3" />
                  <div>
                    <p className="font-medium text-gray-900">Detailed Statistics</p>
                    <p className="text-sm text-gray-500">Advanced player and team analytics</p>
                  </div>
                </Link>

                {/* Player Statistics */}
                <Link
                  href="/players"
                  className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <Users className="h-6 w-6 text-indigo-600 mr-3" />
                  <div>
                    <p className="font-medium text-gray-900">Player Management</p>
                    <p className="text-sm text-gray-500">Manage players and view profiles</p>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'standings' && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Tournament Standings</h3>
            </div>
            {standings.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-gray-500">No standings available yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Rank
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Team
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Matches
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        W-L
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Win %
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Avg Score
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total Score
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {standings.map((standing, index) => (
                      <tr key={standing.teamId} className={index < 3 ? 'bg-yellow-50' : ''}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          #{standing.rank}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{standing.teamName}</div>
                            <div className="text-sm text-gray-500">{standing.captainName}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {standing.matchesPlayed}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {standing.matchesWon}-{standing.matchesLost}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {standing.winPercentage}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {standing.averageScore}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {standing.totalScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'rosters' && (
          <div className="space-y-4">
            {rosterMessage && (
              <div className={`p-3 rounded-md border text-sm ${rosterMessage.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                {rosterMessage.text}
              </div>
            )}

            {registeredTeams.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
                No teams registered in this tournament yet.
              </div>
            ) : (
              registeredTeams.map((reg: any) => {
                const team = reg.teamDetails;
                const teamId = reg.teamId;
                const roster = teamRosters[teamId] || [];
                const isExpanded = expandedTeam === teamId;
                const isAddingHere = addingPlayerTo === teamId;

                return (
                  <div key={teamId} className="bg-white rounded-lg shadow">
                    {/* Team header */}
                    <div
                      className="px-6 py-4 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                      onClick={() => setExpandedTeam(isExpanded ? null : teamId)}
                    >
                      <div className="flex items-center space-x-3">
                        <Users className="h-5 w-5 text-blue-600" />
                        <div>
                          <span className="font-medium text-gray-900">{team?.name || 'Unknown Team'}</span>
                          <span className="ml-3 text-sm text-gray-500">Captain: {team?.captainName}</span>
                        </div>
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {roster.length} player{roster.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      {isExpanded ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
                    </div>

                    {/* Roster content */}
                    {isExpanded && (
                      <div className="border-t border-gray-200 px-6 py-4">
                        {roster.length === 0 ? (
                          <p className="text-sm text-gray-500 mb-4">No players assigned to this team yet.</p>
                        ) : (
                          <div className="space-y-2 mb-4">
                            {roster.map((entry: any) => (
                              <div key={entry.playerId} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-md">
                                <div className="flex items-center space-x-3">
                                  <div className="h-7 w-7 rounded-full bg-blue-100 flex items-center justify-center text-xs font-medium text-blue-700">
                                    {entry.playerDetails?.name?.charAt(0) || '?'}
                                  </div>
                                  <div>
                                    <span className="text-sm font-medium text-gray-900">{entry.playerDetails?.name || 'Unknown'}</span>
                                    <span className="ml-2 text-xs text-gray-500 capitalize">{entry.role}</span>
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleRemovePlayer(teamId, entry.playerId)}
                                  className="p-1 text-gray-400 hover:text-red-600 rounded"
                                  title="Remove from roster"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Add player form */}
                        {isAddingHere ? (
                          <div className="flex items-end space-x-3 mt-2">
                            <div className="flex-1">
                              <label className="block text-xs font-medium text-gray-700 mb-1">Player</label>
                              <select
                                value={selectedPlayerId}
                                onChange={(e) => setSelectedPlayerId(e.target.value)}
                                className="block w-full border-gray-300 rounded-md shadow-sm text-sm focus:ring-blue-500 focus:border-blue-500"
                              >
                                <option value="">Select player</option>
                                {getAvailablePlayers(teamId).map((p) => (
                                  <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">Role</label>
                              <select
                                value={selectedRole}
                                onChange={(e) => setSelectedRole(e.target.value)}
                                className="block border-gray-300 rounded-md shadow-sm text-sm focus:ring-blue-500 focus:border-blue-500"
                              >
                                <option value="regular">Regular</option>
                                <option value="captain">Captain</option>
                                <option value="alternate">Alternate</option>
                              </select>
                            </div>
                            <button
                              onClick={() => handleAddPlayer(teamId)}
                              disabled={!selectedPlayerId}
                              className="px-3 py-2 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                            >
                              Add
                            </button>
                            <button
                              onClick={() => { setAddingPlayerTo(null); setSelectedPlayerId(''); }}
                              className="px-3 py-2 text-sm font-medium rounded-md text-gray-700 bg-gray-100 hover:bg-gray-200"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => { setAddingPlayerTo(teamId); setExpandedTeam(teamId); setSelectedPlayerId(''); }}
                            className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Add Player
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'statistics' && statistics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <h4 className="text-lg font-medium text-gray-900 mb-2">Participation</h4>
              <dl className="space-y-2">
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Total Teams</dt>
                  <dd className="text-sm font-medium text-gray-900">{statistics.totalTeams}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Total Players</dt>
                  <dd className="text-sm font-medium text-gray-900">{statistics.totalPlayers}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Total Games</dt>
                  <dd className="text-sm font-medium text-gray-900">{statistics.totalGames}</dd>
                </div>
              </dl>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h4 className="text-lg font-medium text-gray-900 mb-2">Scoring Records</h4>
              <dl className="space-y-2">
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Highest Game</dt>
                  <dd className="text-sm font-medium text-gray-900">{statistics.highestGame}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Highest Series</dt>
                  <dd className="text-sm font-medium text-gray-900">{statistics.highestSeries}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Average Score</dt>
                  <dd className="text-sm font-medium text-gray-900">{statistics.averageScore}</dd>
                </div>
              </dl>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <h4 className="text-lg font-medium text-gray-900 mb-2">Tournament Progress</h4>
              <dl className="space-y-2">
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Sessions Completed</dt>
                  <dd className="text-sm font-medium text-gray-900">{statistics.sessionsCompleted}/{statistics.totalSessions}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Total Matches</dt>
                  <dd className="text-sm font-medium text-gray-900">{statistics.totalMatches}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Completed Matches</dt>
                  <dd className="text-sm font-medium text-gray-900">{statistics.completedMatches}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}