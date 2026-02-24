import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [movies, setMovies] = useState([]);
  const [anime, setAnime] = useState([]);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("movies");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [omdbData, setOmdbData] = useState(null);
  const [youtubeVideos, setYoutubeVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [page, setPage] = useState(1);
  const [relatedAnime, setRelatedAnime] = useState([]);

  // TMDB API: https://www.themoviedb.org/settings/api
  const TMDB_API_KEY = "de9b8b9f57f23fa5e59df01f64a02f48"; 
  const TMDB_BASE_URL = "https://api.themoviedb.org/3";

  // OMDb API: https://www.omdbapi.com/apikey.aspx
  const OMDB_API_KEY = "8d330164";
  const OMDB_BASE_URL = "https://www.omdbapi.com";

  // YouTube API
  const YOUTUBE_API_KEY = "AIzaSyCpNpn0V5m4KAaaNtq8-lzDH-GOfXmSnhE";
  const YOUTUBE_BASE_URL = "https://www.googleapis.com/youtube/v3";

  // Jikan API (Anime) - Free, no API key needed!
  const JIKAN_BASE_URL = "https://api.jikan.moe/v4";

  // Fetch popular movies from TMDB
  const fetchMovies = async (pageNum = 1) => {
    setLoading(true);
    try {
      const url = `${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}&page=${pageNum}`;
      console.log("Fetching from:", url);
      const res = await axios.get(url);
      console.log("Movies response:", res.data);
      setMovies(res.data.results || []);
      setPage(pageNum);
    } catch (error) {
      console.error("TMDB Error:", error.response?.status, error.message);
      alert(`TMDB API error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Search movies from TMDB
  const searchMovies = async () => {
    if (!search.trim()) return fetchMovies();
    
    setLoading(true);
    try {
      const url = `${TMDB_BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${search}`;
      console.log("Searching:", url);
      const res = await axios.get(url);
      setMovies(res.data.results || []);
      setPage(1);
    } catch (error) {
      console.error("Search error:", error);
      alert("Search error!");
    } finally {
      setLoading(false);
    }
  };

  // Get movie details from TMDB + OMDb
  const getMovieDetails = async (movieId, movieTitle) => {
    try {
      // Get TMDB data
      const res = await axios.get(
        `${TMDB_BASE_URL}/movie/${movieId}?api_key=${TMDB_API_KEY}`
      );
      setSelectedMovie(res.data);

      // Get OMDb data (bonus ratings)
      if (movieTitle) {
        try {
          const omdbRes = await axios.get(
            `${OMDB_BASE_URL}/?t=${encodeURIComponent(movieTitle)}&type=movie&apikey=${OMDB_API_KEY}`
          );
          if (omdbRes.data.Response === "True") {
            setOmdbData(omdbRes.data);
          }
        } catch (err) {
          console.log("OMDb data not found");
        }

        // Get YouTube videos
        await getYoutubeVideos(movieTitle);
      }
    } catch (error) {
      alert("Error fetching movie details!");
    }
  };

  // Get anime details from Jikan
  const getAnimeDetails = async (animeId, animeTitle) => {
    try {
      // Get Jikan data
      const res = await axios.get(
        `${JIKAN_BASE_URL}/anime/${animeId}`
      );
      console.log("Anime data fetched:", res.data.data);
      setSelectedMovie(res.data.data);
      setOmdbData(null); // Clear OMDb data for anime

      // Get YouTube trailers
      if (animeTitle) {
        await getYoutubeVideos(animeTitle);
      }
      // Fetch recommendations and related entries
      try {
        const recRes = await axios.get(`${JIKAN_BASE_URL}/anime/${animeId}/recommendations`);
        const recs = (recRes.data.data || []).map(r => r.entry || r);

        const relRes = await axios.get(`${JIKAN_BASE_URL}/anime/${animeId}/relations`);
        // relations: array of objects each with entry(s)
        const rels = (relRes.data.data || []).flatMap(rel => {
          if (Array.isArray(rel.entry)) return rel.entry;
          if (Array.isArray(rel.entries)) return rel.entries;
          return [];
        });

        // normalize items to have mal_id, title, images
        const combined = [...recs, ...rels].map(item => {
          // item may be {mal_id, title, images} or nested under 'entry'
          return item?.mal_id ? item : item?.entry || item;
        });

        // dedupe by mal_id
        const uniq = [];
        const seen = new Set();
        for (const a of combined) {
          const id = a?.mal_id;
          if (!id) continue;
          if (!seen.has(id)) {
            seen.add(id);
            uniq.push(a);
          }
        }
        setRelatedAnime(uniq.slice(0, 12));
      } catch (err) {
        console.log('Related anime fetch error', err);
        setRelatedAnime([]);
      }
    } catch (error) {
      console.error("Anime details error:", error);
      alert("Error fetching anime details!");
    }
  };

  // Get OMDb movie info (optional supplementary data)
  const getOMDbInfo = async (title) => {
    if (!OMDB_API_KEY || OMDB_API_KEY === "YOUR_OMDB_API_KEY") return null;
    
    try {
      const res = await axios.get(
        `${OMDB_BASE_URL}?apikey=${OMDB_API_KEY}&t=${title}`
      );
      return res.data;
    } catch (error) {
      console.log("OMDb API error");
      return null;
    }
  };

  // Get YouTube related videos
  const getYoutubeVideos = async (movieTitle) => {
    try {
      const res = await axios.get(`${YOUTUBE_BASE_URL}/search`, {
        params: {
          q: `${movieTitle} trailer`,
          part: "snippet",
          maxResults: 6,
          type: "video",
          key: YOUTUBE_API_KEY
        }
      });
      setYoutubeVideos(res.data.items || []);
    } catch (error) {
      console.log("YouTube API error");
      setYoutubeVideos([]);
    }
  };

  // Fetch anime from Jikan API (Free, no key needed!)
  const fetchAnime = async (pageNum = 1) => {
    setLoading(true);
    try {
      const url = `${JIKAN_BASE_URL}/anime?page=${pageNum}&limit=25`;
      console.log("Fetching anime:", url);
      const res = await axios.get(url);
      setAnime(res.data.data || []);
      setPage(pageNum);
    } catch (error) {
      console.error("Anime error:", error);
      alert("Anime API error!");
    } finally {
      setLoading(false);
    }
  };

  // Search anime
  const searchAnime = async () => {
    if (!search.trim()) return fetchAnime();
    
    setLoading(true);
    try {
      const url = `${JIKAN_BASE_URL}/anime?q=${encodeURIComponent(search)}&limit=25`;
      console.log("Searching Jikan:", url);
      const res = await axios.get(url);
      setAnime(res.data.data || []);
      setPage(1);
      // If there are results, fetch related/recommendations for the top result
      if (res.data.data && res.data.data.length > 0) {
        const top = res.data.data[0];
        try {
          const recRes = await axios.get(`${JIKAN_BASE_URL}/anime/${top.mal_id}/recommendations`);
          const recs = (recRes.data.data || []).map(r => r.entry || r);

          const relRes = await axios.get(`${JIKAN_BASE_URL}/anime/${top.mal_id}/relations`);
          const rels = (relRes.data.data || []).flatMap(rel => {
            if (Array.isArray(rel.entry)) return rel.entry;
            if (Array.isArray(rel.entries)) return rel.entries;
            return [];
          });

          const combined = [...recs, ...rels].map(item => item?.mal_id ? item : item?.entry || item);
          const uniq = [];
          const seen = new Set();
          for (const a of combined) {
            const id = a?.mal_id;
            if (!id) continue;
            if (!seen.has(id)) { seen.add(id); uniq.push(a); }
          }
          setRelatedAnime(uniq.slice(0, 12));
        } catch (err) {
          console.log('Search-related anime fetch error', err);
          setRelatedAnime([]);
        }
      } else {
        setRelatedAnime([]);
      }
    } catch (error) {
      console.error("Search error:", error);
      alert("Anime search error!");
    } finally {
      setLoading(false);
    }
  };

  // Add/Remove favorites
  const toggleFavorite = (movie) => {
    const exists = favorites.find(fav => fav.id === movie.id);
    if (exists) {
      setFavorites(favorites.filter(fav => fav.id !== movie.id));
    } else {
      setFavorites([...favorites, movie]);
    }
  };

  const isFavorite = (movieId) => favorites.some(fav => fav.id === movieId);

  useEffect(() => {
    fetchMovies();
  }, []);

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="logo-section">
          <h1 className="logo-text">🌟 SSR Anime</h1>
          <p className="tagline">Movies & Anime Explorer</p>
        </div>
        <p className="header-subtitle">Discover Your Next Favorite</p>
      </header>

      {/* Tabs */}
      <div className="tabs">
        <button 
          className={`tab ${activeTab === "movies" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("movies");
            if (movies.length === 0) fetchMovies();
          }}
        >
          🎬 Movies
        </button>
        <button 
          className={`tab ${activeTab === "anime" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("anime");
            if (anime.length === 0) fetchAnime();
          }}
        >
          🎌 Anime
        </button>
      </div>

      {/* Search Bar */}
      <div className="search-container">
        <input
          type="text"
          placeholder={activeTab === "movies" ? "Search movies..." : "Search anime..."}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && (activeTab === "movies" ? searchMovies() : searchAnime())}
          className="search-input"
        />
        <button onClick={activeTab === "movies" ? searchMovies : searchAnime} className="search-btn">
          🔍 Search
        </button>
        <button onClick={() => setFavorites(favorites.length > 0 ? [] : favorites)} className="favorite-btn">
          ❤️ Favorites ({favorites.length})
        </button>
      </div>

      {/* Loading Spinner */}
      {loading && <div className="spinner"></div>}

      {/* Movies/Anime Grid */}
      <div className="movies-grid">
        {activeTab === "movies" ? (
          movies.length === 0 ? (
            <p className="no-results">No movies found. Try another search!</p>
          ) : (
            movies.map((movie) => (
              <div 
                key={movie.id} 
                className="movie-card"
                onClick={() => getMovieDetails(movie.id, movie.title)}
              >
                <div className="movie-poster">
                  {movie.poster_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                      alt={movie.title}
                    />
                  ) : (
                    <div className="no-poster">No Image</div>
                  )}
                </div>
                <div className="movie-info">
                  <h3>{movie.title}</h3>
                  <p className="rating">⭐ {movie.vote_average?.toFixed(1)}/10</p>
                  <p className="year">{movie.release_date?.substring(0, 4)}</p>
                  <button 
                    className="fav-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(movie);
                    }}
                  >
                    {isFavorite(movie.id) ? "❤️ Saved" : "🤍 Save"}
                  </button>
                </div>
              </div>
            ))
          )
        ) : (
          anime.length === 0 ? (
            <p className="no-results">No anime found. Try another search!</p>
          ) : (
            anime.map((item) => (
              <div 
                key={item.mal_id} 
                className="movie-card"
                onClick={() => getAnimeDetails(item.mal_id, item.title)}
              >
                <div className="movie-poster">
                  {item.images?.jpg?.image_url ? (
                    <img
                      src={item.images.jpg.image_url}
                      alt={item.title}
                    />
                  ) : (
                    <div className="no-poster">No Image</div>
                  )}
                </div>
                <div className="movie-info">
                  <h3>{item.title}</h3>
                  <p className="rating">⭐ {item.score?.toFixed(1)}/10</p>
                  <p className="year">{item.year || item.aired?.prop?.from?.year}</p>
                  <button 
                    className="fav-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(item);
                    }}
                  >
                    {isFavorite(item.mal_id) ? "❤️ Saved" : "🤍 Save"}
                  </button>
                </div>
              </div>
            ))
          )
        )}
      </div>

      {/* Pagination */}
      <div className="pagination">
        <button 
          onClick={() => activeTab === "movies" ? fetchMovies(page - 1) : fetchAnime(page - 1)} 
          disabled={page === 1}
          className="page-btn"
        >
          ← Previous
        </button>
        <span className="page-num">Page {page}</span>
        <button 
          onClick={() => activeTab === "movies" ? fetchMovies(page + 1) : fetchAnime(page + 1)}
          className="page-btn"
        >
          Next →
        </button>
      </div>

      {/* Movie Details Modal */}
      {selectedMovie && (
        <div className="modal-overlay" onClick={() => {
          setSelectedMovie(null);
          setOmdbData(null);
          setYoutubeVideos([]);
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-btn" onClick={() => {
              setSelectedMovie(null);
              setOmdbData(null);
              setYoutubeVideos([]);
            }}>✕</button>
            
            <div className="modal-body">
              {selectedMovie.poster_path && (
                <img 
                  src={`https://image.tmdb.org/t/p/w500${selectedMovie.poster_path}`}
                  alt={selectedMovie.title}
                  className="modal-poster"
                />
              )}
              {selectedMovie.images?.jpg?.image_url && (
                <img 
                  src={selectedMovie.images.jpg.image_url}
                  alt={selectedMovie.title}
                  className="modal-poster"
                />
              )}
              
              <div className="modal-details">
                <h2>{selectedMovie.title || selectedMovie.name}</h2>
                
                {/* Movie Details */}
                {selectedMovie.release_date && (
                  <>
                    <p className="modal-year">{selectedMovie.release_date?.substring(0, 4)}</p>
                    <p className="modal-rating">⭐ {selectedMovie.vote_average?.toFixed(1)}/10</p>
                  </>
                )}

                {/* Anime Details */}
                {selectedMovie.aired && (
                  <>
                    <p className="modal-year">Year: {selectedMovie.aired?.prop?.from?.year}</p>
                    <p className="modal-rating">⭐ {selectedMovie.score?.toFixed(1)}/10</p>
                    <p className="anime-info">
                      <strong>Episodes:</strong> {selectedMovie.episodes || "N/A"}
                    </p>
                    <p className="anime-info">
                      <strong>Status:</strong> {selectedMovie.status}
                    </p>
                    <p className="anime-info">
                      <strong>Type:</strong> {selectedMovie.type}
                    </p>
                    {selectedMovie.studios && selectedMovie.studios.length > 0 && (
                      <p className="anime-info">
                        <strong>Studios:</strong> {selectedMovie.studios.map(s => s.name).join(", ")}
                      </p>
                    )}
                  </>
                )}
                
                {/* OMDb Ratings */}
                {omdbData && (
                  <div className="omdb-ratings">
                    <p className="ratings-title">🎬 Ratings:</p>
                    <div className="ratings-grid">
                      {omdbData.imdbRating && (
                        <div className="rating-item">
                          <span className="source">IMDb</span>
                          <span className="value">{omdbData.imdbRating}/10</span>
                        </div>
                      )}
                      {omdbData.Ratings?.map((rating, idx) => (
                        <div key={idx} className="rating-item">
                          <span className="source">{rating.Source === "Internet Movie Database" ? "IMDb" : rating.Source}</span>
                          <span className="value">{rating.Value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="modal-genres">
                  {selectedMovie.genres?.map(genre => (
                    <span key={genre.id || genre.mal_id} className="genre-tag">
                      {genre.name}
                    </span>
                  ))}
                </div>

                <p className="modal-overview"><strong>Overview:</strong></p>
                <p className="overview-text">{selectedMovie.overview || selectedMovie.synopsis}</p>

                <div className="modal-stats">
                  {selectedMovie.runtime && (
                    <div className="stat">
                      <strong>Duration:</strong> {selectedMovie.runtime} min
                    </div>
                  )}
                  {selectedMovie.budget && selectedMovie.budget > 0 && (
                    <div className="stat">
                      <strong>Budget:</strong> ${(selectedMovie.budget / 1000000).toFixed(1)}M
                    </div>
                  )}
                  {selectedMovie.revenue && selectedMovie.revenue > 0 && (
                    <div className="stat">
                      <strong>Revenue:</strong> ${(selectedMovie.revenue / 1000000).toFixed(1)}M
                    </div>
                  )}
                  {selectedMovie.original_language && (
                    <div className="stat">
                      <strong>Language:</strong> {selectedMovie.original_language?.toUpperCase()}
                    </div>
                  )}
                  {selectedMovie.episodes && (
                    <div className="stat">
                      <strong>Episodes:</strong> {selectedMovie.episodes}
                    </div>
                  )}
                </div>

                {/* OMDb Additional Info */}
                {omdbData && (
                  <div className="omdb-info">
                    {omdbData.Director && (
                      <p><strong>Director:</strong> {omdbData.Director}</p>
                    )}
                    {omdbData.Actors && (
                      <p><strong>Cast:</strong> {omdbData.Actors}</p>
                    )}
                    {omdbData.Awards && (
                      <p><strong>Awards:</strong> {omdbData.Awards}</p>
                    )}
                    {omdbData.BoxOffice && (
                      <p><strong>Box Office:</strong> {omdbData.BoxOffice}</p>
                    )}
                  </div>
                )}

                {/* Movie Trailer - Main */}
                {youtubeVideos.length > 0 && activeTab === "movies" && (
                  <div className="anime-trailer-section">
                    <p className="section-title">🎬 Official Trailer</p>
                    <div className="trailer-embed">
                      <iframe
                        width="100%"
                        height="315"
                        src={`https://www.youtube-nocookie.com/embed/${youtubeVideos[0].id.videoId}?autoplay=0`}
                        title={youtubeVideos[0].snippet.title}
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    </div>
                  </div>
                )}

                {/* Anime Trailer - Main (Jikan Official) */}
                {selectedMovie.trailer?.embed_url && activeTab === "anime" && (
                  <div className="anime-trailer-section">
                    <p className="section-title">🎬 Official Trailer</p>
                    <div className="trailer-embed">
                      <iframe
                        width="100%"
                        height="315"
                        src={selectedMovie.trailer.embed_url}
                        title={selectedMovie.title}
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    </div>
                  </div>
                )}

                {/* Anime Trailer - YouTube Fallback */}
                {youtubeVideos.length > 0 && activeTab === "anime" && !selectedMovie.trailer?.embed_url && (
                  <div className="anime-trailer-section">
                    <p className="section-title">🎬 YouTube Trailer</p>
                    <div className="trailer-embed">
                      <iframe
                        width="100%"
                        height="315"
                        src={`https://www.youtube-nocookie.com/embed/${youtubeVideos[0].id.videoId}?autoplay=0`}
                        title={youtubeVideos[0].snippet.title}
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    </div>
                  </div>
                )}

                {/* YouTube Videos Grid */}
                {youtubeVideos.length > 0 && (
                  <div className="youtube-section">
                    <p className="section-title">🎥 {activeTab === "movies" ? "Related Videos" : "More Trailers"}</p>
                    <div className="youtube-grid">
                      {youtubeVideos.map((video) => (
                        <div key={video.id.videoId} className="youtube-item">
                          <a 
                            href={`https://www.youtube.com/watch?v=${video.id.videoId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="youtube-link"
                          >
                            <img 
                              src={video.snippet.thumbnails.default.url}
                              alt={video.snippet.title}
                              className="youtube-thumbnail"
                            />
                            <p className="youtube-title">{video.snippet.title}</p>
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Related Anime */}
                {relatedAnime && relatedAnime.length > 0 && activeTab === "anime" && (
                  <div className="related-anime-section">
                    <p className="section-title">🔁 Related Anime</p>
                    <div className="related-grid">
                      {relatedAnime.map((a) => (
                        <div
                          key={a.mal_id}
                          className="related-card"
                          onClick={(e) => {
                            e.stopPropagation();
                            // open related anime details
                            getAnimeDetails(a.mal_id, a.title || a.name);
                          }}
                        >
                          <div className="related-poster">
                            {a.images?.jpg?.image_url ? (
                              <img src={a.images.jpg.image_url} alt={a.title || a.name} />
                            ) : a.image_url ? (
                              <img src={a.image_url} alt={a.title || a.name} />
                            ) : (
                              <div className="no-poster">No Image</div>
                            )}
                          </div>
                          <div className="related-info">
                            <p className="related-title">{a.title || a.name}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button 
                  className="modal-fav-btn"
                  onClick={() => {
                    toggleFavorite(selectedMovie);
                  }}
                >
                  {isFavorite(selectedMovie.id) ? "❤️ Remove from Favorites" : "🤍 Add to Favorites"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <div className="footer-section">
            <h3>🌟 SSR Anime</h3>
            <p>Your ultimate destination for movies and anime exploration</p>
          </div>
          <div className="footer-section">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="#movies">Popular Movies</a></li>
              <li><a href="#anime">Trending Anime</a></li>
              <li><a href="#favorites">My Favorites</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Data Sources</h4>
            <ul>
              <li>🎬 </li>
              <li>🎌  (MyAnimeList)</li>
              <li>⭐ </li>
              <li>📹 </li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Follow Us</h4>
            <div className="social-links">
              <a href="#" className="social-link">Twitter</a>
              <a href="#" className="social-link">Instagram</a>
              <a href="#" className="social-link">Discord</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 SSR Anime. All rights reserved. | Powered by React + Vite</p>
        </div>
      </footer>
    </div>
  );
}

export default App;