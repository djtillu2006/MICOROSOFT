
import os
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from project_processor import extract_archive, analyze_project

def test():
    archive_path = "../test.zip"
    extract_dir = "../storage/extracted/test-job"
    
    print("Testing extract_archive...")
    success, error = extract_archive(archive_path, extract_dir)
    print(f"Extract success: {success}, error: {error}")
    print(f"Extract dir contents: {os.listdir(extract_dir) if os.path.exists(extract_dir) else 'NO DIR'}")
    
    print("\nTesting analyze_project...")
    analysis = analyze_project(extract_dir)
    print(f"Analysis: {analysis}")

if __name__ == "__main__":
    test()
