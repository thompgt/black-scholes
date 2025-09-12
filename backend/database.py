from sqlalchemy import create_engine, Column, Integer, String, JSON, DateTime, func, UniqueConstraint
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
import hashlib
import json
from datetime import datetime, timedelta

# Database connection - use SQLite for simplicity
DATABASE_URL = "sqlite:///./cache.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Model definition
class CalculationCache(Base):
    __tablename__ = "calculation_cache"
    
    id = Column(Integer, primary_key=True, index=True)
    model_id = Column(String, nullable=False)
    parameters_hash = Column(String, nullable=False)
    parameters = Column(String, nullable=False)  # Storing as JSON string
    result = Column(String, nullable=False)  # Storing as JSON string
    created_at = Column(DateTime, default=func.now())
    last_accessed = Column(DateTime, default=func.now(), onupdate=func.now())
    access_count = Column(Integer, default=1)
    
    __table_args__ = (UniqueConstraint('model_id', 'parameters_hash'),)

# Create tables
def init_db():
    Base.metadata.create_all(bind=engine)

def get_parameters_hash(parameters):
    """Generate a consistent hash from parameters dict"""
    # Normalize parameters to ensure consistent hashing
    normalized_params = {}
    for key, value in parameters.items():
        if isinstance(value, (int, float)):
            # Round numeric values to reduce unnecessary cache misses
            normalized_params[key] = round(float(value), 4)
        elif isinstance(value, str):
            try:
                # Try to convert string to float for numeric parameters
                float_val = float(value)
                normalized_params[key] = round(float_val, 4)
            except ValueError:
                # Keep as string if it's not numeric
                normalized_params[key] = value
        else:
            normalized_params[key] = value
            
    # Create sorted JSON string for consistent hashing
    param_str = json.dumps(normalized_params, sort_keys=True)
    return hashlib.md5(param_str.encode()).hexdigest()

def get_cached_result(model_id, parameters):
    """Try to get cached result"""
    db = SessionLocal()
    try:
        param_hash = get_parameters_hash(parameters)
        print(f"Looking for cache with hash: {param_hash} for parameters: {parameters}")
        cache_entry = db.query(CalculationCache).filter(
            CalculationCache.model_id == model_id,
            CalculationCache.parameters_hash == param_hash
        ).first()
        
        if cache_entry:
            # Update access stats
            cache_entry.access_count += 1
            cache_entry.last_accessed = datetime.now()
            db.commit()
            print(f"Cache hit! Returning cached result.")
            return json.loads(cache_entry.result)
        print(f"Cache miss! No entry found.")
        return None
    finally:
        db.close()

def cache_result(model_id, parameters, result):
    """Store calculation result in cache"""
    db = SessionLocal()
    try:
        param_hash = get_parameters_hash(parameters)
        print(f"Caching result with hash: {param_hash} for parameters: {parameters}")
        
        # Convert result to JSON string
        result_json = json.dumps(result)
        parameters_json = json.dumps(parameters)
        
        # Check if entry already exists (in case of race condition)
        existing_entry = db.query(CalculationCache).filter(
            CalculationCache.model_id == model_id,
            CalculationCache.parameters_hash == param_hash
        ).first()
        
        if existing_entry:
            print(f"Entry already exists, updating...")
            existing_entry.result = result_json
            existing_entry.parameters = parameters_json
            existing_entry.last_accessed = datetime.now()
            existing_entry.access_count += 1
        else:
            print(f"Creating new cache entry...")
            cache_entry = CalculationCache(
                model_id=model_id,
                parameters_hash=param_hash,
                parameters=parameters_json,
                result=result_json
            )
            db.add(cache_entry)
        
        db.commit()
        print(f"Successfully cached result!")
    except Exception as e:
        print(f"Error caching result: {e}")
        db.rollback()
    finally:
        db.close()

def cleanup_old_cache_entries():
    """Remove cache entries older than 7 days with low access counts"""
    db = SessionLocal()
    try:
        week_ago = datetime.now() - timedelta(days=7)
        db.query(CalculationCache).filter(
            CalculationCache.last_accessed < week_ago,
            CalculationCache.access_count < 5  # Keep frequently accessed entries longer
        ).delete()
        db.commit()
    finally:
        db.close()
